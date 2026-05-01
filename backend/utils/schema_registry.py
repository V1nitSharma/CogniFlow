from sqlalchemy.orm import Session
from backend.data_layer.database.models import SchemaRegistry
import logging

logger = logging.getLogger(__name__)

class SchemaService:
    @staticmethod
    def get_column(db: Session, table_name: str, logical_name: str) -> str:
        """
        Retrieves the physical column name for a given logical name.
        Defaults to logical_name if no mapping is found.
        """
        mapping = db.query(SchemaRegistry).filter(
            SchemaRegistry.table_name == table_name,
            SchemaRegistry.mapped_to == logical_name
        ).first()
        
        if mapping:
            return mapping.column_name
        
        return logical_name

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
