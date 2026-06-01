from backend.core.orchestrator.pipeline import CogniFlowOrchestrator

async def execute_full_pipeline(db, product_id: int, granularity: str = 'daily'):
    orchestrator = CogniFlowOrchestrator(db)
    return await orchestrator.run_analysis(product_id, granularity=granularity)