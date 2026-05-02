from sqlalchemy.orm import Session
from backend.data_layer.database.models import SchemaRegistry
import logging

logger = logging.getLogger(__name__)

class SchemaService:
    @staticmethod
    def get_column(db: Session, table_name: str, logical_name: str):
        """
        Retrieves the physical column name for a given logical name.
        Defaults to logical_name if no mapping is found.
        """
        from backend.data_layer.database import models
        from sqlalchemy import inspect

        model_map = {
            "sales": models.Sales,
            "products": models.Product,
            "features": models.ProductFeatures,
            "forecast_history": models.ForecastHistory
        }
        model = model_map.get(table_name)
        if model is None:
            return logical_name

        VALID_COLUMNS = [c.key for c in inspect(model).mapper.columns]

        mapping = db.query(SchemaRegistry).filter(
            SchemaRegistry.table_name == table_name,
            SchemaRegistry.mapped_to == logical_name
        ).first()

        mapped = mapping.column_name if mapping else logical_name

        if mapped not in VALID_COLUMNS:
            if logical_name in VALID_COLUMNS:
                return logical_name
            return None

        return mapped

    @staticmethod
    def register_mapping(db: Session, table_name: str, mapping: dict):
        """
        mapping: { "uploaded_col": "logical_name" }
        """
        for physical, logical in mapping.items():
            # Check if exists
            existing = db.query(SchemaRegistry).filter(
                SchemaRegistry.table_name == table_name,
                SchemaRegistry.mapped_to == logical
            ).first()
            
            if existing:
                existing.column_name = physical
            else:
                new_map = SchemaRegistry(
                    table_name=table_name,
                    column_name=physical,
                    mapped_to=logical
                )
                db.add(new_map)
        
        db.commit()
        logger.info(f"Registered {len(mapping)} columns for table {table_name}")

schema_service = SchemaService()
