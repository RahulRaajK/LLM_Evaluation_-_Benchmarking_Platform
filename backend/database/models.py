"""
SQLAlchemy ORM models for the LLM Benchmark database.
"""
from sqlalchemy import Column, Integer, String, Text, Float, DateTime, ForeignKey, Enum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database.connection import Base


class Model(Base):
    __tablename__ = "models"

    model_id = Column(Integer, primary_key=True, autoincrement=True)
    model_name = Column(String(255), nullable=False, unique=True)
    model_type = Column(Enum("local", "cloud", name="model_type_enum"), default="local")
    parameters = Column(String(100), nullable=True)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, server_default=func.now())

    responses = relationship("Response", back_populates="model", cascade="all, delete-orphan")


class Prompt(Base):
    __tablename__ = "prompts"

    prompt_id = Column(Integer, primary_key=True, autoincrement=True)
    prompt_text = Column(Text, nullable=False)
    category = Column(String(100), nullable=True)
    expected_answer = Column(Text, nullable=True)
    created_at = Column(DateTime, server_default=func.now())

    responses = relationship("Response", back_populates="prompt", cascade="all, delete-orphan")


class Response(Base):
    __tablename__ = "responses"

    response_id = Column(Integer, primary_key=True, autoincrement=True)
    model_id = Column(Integer, ForeignKey("models.model_id", ondelete="CASCADE"), nullable=False)
    prompt_id = Column(Integer, ForeignKey("prompts.prompt_id", ondelete="CASCADE"), nullable=False)
    response_text = Column(Text, nullable=False)
    response_time_ms = Column(Integer, nullable=True)
    token_count = Column(Integer, nullable=True)
    timestamp = Column(DateTime, server_default=func.now())

    model = relationship("Model", back_populates="responses")
    prompt = relationship("Prompt", back_populates="responses")
    evaluation = relationship("Evaluation", back_populates="response", uselist=False, cascade="all, delete-orphan")


class Evaluation(Base):
    __tablename__ = "evaluations"

    evaluation_id = Column(Integer, primary_key=True, autoincrement=True)
    response_id = Column(Integer, ForeignKey("responses.response_id", ondelete="CASCADE"), nullable=False, unique=True)
    accuracy_score = Column(Float, default=0.0)
    similarity_score = Column(Float, default=0.0)
    hallucination_score = Column(Float, default=0.0)
    completeness_score = Column(Float, default=0.0)
    relevance_score = Column(Float, default=0.0)
    final_score = Column(Float, default=0.0)
    details = Column(Text, nullable=True)
    created_at = Column(DateTime, server_default=func.now())

    response = relationship("Response", back_populates="evaluation")


class Dataset(Base):
    __tablename__ = "datasets"

    dataset_id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, server_default=func.now())

    items = relationship("DatasetItem", back_populates="dataset", cascade="all, delete-orphan")


class DatasetItem(Base):
    __tablename__ = "dataset_items"

    item_id = Column(Integer, primary_key=True, autoincrement=True)
    dataset_id = Column(Integer, ForeignKey("datasets.dataset_id", ondelete="CASCADE"), nullable=False)
    question = Column(Text, nullable=False)
    expected_answer = Column(Text, nullable=True)
    category = Column(String(100), nullable=True)
    difficulty = Column(Enum("easy", "medium", "hard", name="difficulty_enum"), default="medium")

    dataset = relationship("Dataset", back_populates="items")
