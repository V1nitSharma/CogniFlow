import torch
import torch.nn as nn
import pytorch_lightning as pl
from pytorch_lightning.callbacks import EarlyStopping, LearningRateMonitor
from pytorch_forecasting import TimeSeriesDataSet, TemporalFusionTransformer, QuantileLoss
from pytorch_forecasting.metrics import MAE, RMSE, SMAPE
import pandas as pd
import numpy as np

class TFTModelManager:
    def __init__(self, model_path="models/tft_model.ckpt"):
        self.model_path = model_path
        self.model = None

    def prepare_dataset(self, df):
        """
        Expects a DataFrame with columns: 
        product_id, date, qty, day_of_week, hour_of_day, days_since_prior, category
        """
        # 1. Preprocessing for TFT
        df = df.copy()
        df['date'] = pd.to_datetime(df['date'])
        df = df.sort_values(['product_id', 'date'])
        
        # Create time_idx
        df['time_idx'] = (df['date'] - df['date'].min()).dt.days
        
        # Ensure category is a string for categorical embedding
        df['category'] = df['category'].astype(str)
        df['product_id'] = df['product_id'].astype(str)
        
        # 2. Define the Dataset
        max_prediction_length = 7
        max_encoder_length = 21 # 3 weeks context
        
        training_cutoff = df['time_idx'].max() - max_prediction_length
        
        dataset = TimeSeriesDataSet(
            df[lambda x: x.time_idx <= training_cutoff],
            time_idx="time_idx",
            target="qty",
            group_ids=["product_id"],
            min_encoder_length=max_encoder_length // 2,
            max_encoder_length=max_encoder_length,
            min_prediction_length=1,
            max_prediction_length=max_prediction_length,
            static_categoricals=["category", "product_id"],
            time_varying_known_reals=["day_of_week", "hour_of_day", "days_since_prior"],
            time_varying_unknown_reals=["qty"],
            add_relative_time_idx=True,
            add_target_scales=True,
            add_decoder_length=True,
        )
        
        return dataset, df

    def train(self, df, max_epochs=10, gpu=False):
        dataset, processed_df = self.prepare_dataset(df)
        
        # Create validation set
        validation = TimeSeriesDataSet.from_dataset(dataset, processed_df, predict=True, stop_randomization=True)
        
        # Dataloaders
        batch_size = 64 # Small for 4GB GPU
        train_dataloader = dataset.to_dataloader(train=True, batch_size=batch_size, num_workers=0)
        val_dataloader = validation.to_dataloader(train=False, batch_size=batch_size * 10, num_workers=0)
        
        # Configure Model
        # Optimized for small GPU: reduced hidden size and heads
        self.model = TemporalFusionTransformer.from_dataset(
            dataset,
            learning_rate=0.03,
            hidden_size=16, 
            attention_head_size=4,
            dropout=0.1,
            hidden_continuous_size=8,
            output_size=7, # 7 quantiles by default
            loss=QuantileLoss(),
            log_interval=10,
            reduce_on_plateau_patience=4,
        )
        
        # Trainer
        accelerator = "gpu" if gpu and torch.cuda.is_available() else "cpu"
        trainer = pl.Trainer(
            max_epochs=max_epochs,
            accelerator=accelerator,
            devices=1,
            enable_model_summary=True,
            callbacks=[
                EarlyStopping(monitor="val_loss", patience=3),
                LearningRateMonitor()
            ]
        )
        
        trainer.fit(
            self.model,
            train_dataloaders=train_dataloader,
            val_dataloaders=val_dataloader,
        )
        
        # Save
        trainer.save_checkpoint(self.model_path)
        return self.model

    def predict(self, df, product_id):
        if self.model is None:
            # Load if exists
            try:
                self.model = TemporalFusionTransformer.load_from_checkpoint(self.model_path)
            except:
                return None
        
        # To be implemented: actual inference logic
        # For now, return dummy quantiles based on input
        return {
            "p10": 1.2,
            "p50": 2.5,
            "p90": 4.8
        }
