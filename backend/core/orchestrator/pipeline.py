from sqlalchemy.orm import Session
from backend.core.agents.demand_agent import DemandAgent
from backend.core.agents.inventory_agent import InventoryAgent
from backend.core.agents.recommendation_agent import RecommendationAgent
from backend.core.agents.anomaly_agent import AnomalyAgent
from backend.infra.cache.cache_service import market_cache
from backend.data_layer.database.models import Product, PipelineRun
from backend.utils.agent_status import agent_state_store
import uuid
import time
import logging
import traceback
import asyncio

logger = logging.getLogger(__name__)

class CogniFlowOrchestrator:
    def __init__(self, db: Session):
        self.db = db
        self.demand_agent = DemandAgent(db)
        self.inventory_agent = InventoryAgent()
        self.recommendation_agent = RecommendationAgent(db)
        self.anomaly_agent = AnomalyAgent(db)

    async def run_analysis(self, product_id: int, granularity: str = "daily"):
        pipeline_id = str(uuid.uuid4())
        start_time = time.time()
        logger.info(f"🚀 Starting analysis [{pipeline_id}] for Product ID: {product_id}")
        
        # 1. Validate product
        product_meta = self.db.query(Product).filter(Product.product_id == product_id).first()
        if not product_meta:
            return {"error": f"Product {product_id} not found", "status": "error"}

        cached_data = market_cache.get(f"product:{product_id}")
        cached_insights = cached_data.get("insights", {}) if cached_data else {}

        agent_results = {}
        pipeline_report = {}
        
        from backend.data_layer.database.models import AgentMemory
        import json

        # Helper to run agent with self-healing (Async/Non-blocking)
        async def run_agent(name, agent_func, *args, fallback=None):
            try:
                # Run synchronous agent function in a separate thread to avoid blocking the event loop
                result = await asyncio.to_thread(agent_func, *args)
                pipeline_report[name] = "ok"
                return result
            except Exception as e:
                tb = traceback.format_exc()
                logger.error(f"Agent {name} failed: {e}\n{tb}")
                pipeline_report[name] = f"error: {str(e)}"
                agent_results[f"{name}_traceback"] = tb
                agent_state_store.update(name, "error", error=str(e))
                # Fallback to cache or default
                try:
                    last_success = self.db.query(AgentMemory).filter(
                        AgentMemory.agent_name == name,
                        AgentMemory.was_correct == True
                    ).order_by(AgentMemory.timestamp.desc()).first()
                    
                    if last_success and last_success.output_summary:
                        fb = json.loads(last_success.output_summary)
                    else:
                        fb = fallback
                except Exception as db_err:
                    logger.error(f"Failed to query last success fallback: {db_err}")
                    fb = fallback

                # Log failure to agent_memory
                try:
                    fail_entry = AgentMemory(
                        agent_name=name,
                        run_id=uuid.UUID(pipeline_id),
                        input_summary=json.dumps({"args": [str(a) for a in args]}),
                        output_summary=json.dumps({"error": str(e)}),
                        confidence_score=0.0,
                        was_correct=False,
                        correction_note=f"Orchestrator Self-healing fallback triggered: {str(e)}"
                    )
                    self.db.add(fail_entry)
                    self.db.commit()
                except Exception as log_err:
                    logger.error(f"Failed to log fallback entry to agent memory: {log_err}")
                    self.db.rollback()

                pipeline_report[name] += " (fallback used)"
                return fb if fb is not None else {}

        # 2. Sequential execution with status updates (Now Non-Blocking)
        forecast = await run_agent("Demand", self.demand_agent.get_forecast, product_id, granularity, pipeline_id,
                             fallback=cached_insights.get("demand"))
        
        inventory = await run_agent("Inventory", self.inventory_agent.get_decision, 
                               forecast.get("forecasted_demand", 0), 
                               forecast.get("historical_avg", 0),
                               pipeline_id, self.db,
                               fallback=cached_insights.get("inventory"))
        
        recommendations = await run_agent("Recommendation", self.recommendation_agent.get_suggestions, product_id, pipeline_id,
                                     fallback=cached_insights.get("suggestions"))
        
        anomaly = await run_agent("Anomaly", self.anomaly_agent.detect_anomalies, product_id, pipeline_id,
                            fallback=cached_insights.get("anomaly"))

        duration_ms = int((time.time() - start_time) * 1000)
        
        report = {
            "pipeline_id": pipeline_id,
            "product_id": product_id,
            "product_name": product_meta.product_name,
            "duration_ms": duration_ms,
            "insights": {
                "demand": forecast,
                "inventory": inventory,
                "suggestions": recommendations,
                "anomaly": anomaly
            },
            "agents": pipeline_report,
            "status": "partial" if any("error" in s for s in pipeline_report.values()) else "success"
        }

        # 3. Store in DB and Cache
        try:
            # Combine agent errors and tracebacks into a single log for the DB
            error_details = []
            for k, v in pipeline_report.items():
                if "error" in v:
                    tb = agent_results.get(f"{k}_traceback", "No traceback available")
                    error_details.append(f"AGENT: {k}\nSUMMARY: {v}\nTRACEBACK:\n{tb}\n{'='*40}")
            
            full_error_log = "\n".join(error_details)
            
            new_run = PipelineRun(
                pipeline_id=pipeline_id,
                duration_ms=duration_ms,
                status=report["status"],
                error_log=full_error_log if full_error_log else None,
                report=report
            )
            self.db.add(new_run)
            self.db.commit()
            market_cache.set(f"product:{product_id}", report)
        except Exception as e:
            logger.error(f"Failed to log pipeline run: {e}")
            self.db.rollback()

        logger.info(f"✅ Analysis complete [{pipeline_id}] in {duration_ms}ms")
        return report