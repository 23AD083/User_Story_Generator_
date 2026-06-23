from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text, func
from sqlalchemy.orm import relationship
from app.core.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String, nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, server_default=func.now())

    projects = relationship("Project", back_populates="owner", cascade="all, delete-orphan")
    requirements = relationship("Requirement", back_populates="creator", cascade="all, delete-orphan")
    comments = relationship("Comment", back_populates="author", cascade="all, delete-orphan")
    audit_logs = relationship("AuditLog", back_populates="user", cascade="all, delete-orphan")


class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True, nullable=False)
    description = Column(Text, nullable=True)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    owner = relationship("User", back_populates="projects")
    requirements = relationship("Requirement", back_populates="project", cascade="all, delete-orphan")
    epics = relationship("Epic", back_populates="project", cascade="all, delete-orphan")
    sprint_plans = relationship("SprintPlan", back_populates="project", cascade="all, delete-orphan")


class Requirement(Base):
    __tablename__ = "requirements"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True, nullable=False)
    description = Column(Text, nullable=False)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    creator_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    status = Column(String, default="Draft")  # Draft, Processing, Completed, Failed
    file_url = Column(String, nullable=True)  # local storage file path
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    project = relationship("Project", back_populates="requirements")
    creator = relationship("User", back_populates="requirements")
    user_stories = relationship("UserStory", back_populates="requirement", cascade="all, delete-orphan")
    ai_requests = relationship("AIRequest", back_populates="requirement", cascade="all, delete-orphan")


class Epic(Base):
    __tablename__ = "epics"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True, nullable=False)
    description = Column(Text, nullable=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    project = relationship("Project", back_populates="epics")
    user_stories = relationship("UserStory", back_populates="epic")


class UserStory(Base):
    __tablename__ = "user_stories"

    id = Column(Integer, primary_key=True, index=True)
    epic_id = Column(Integer, ForeignKey("epics.id"), nullable=True)
    requirement_id = Column(Integer, ForeignKey("requirements.id"), nullable=False)
    role = Column(String, nullable=False)
    goal = Column(Text, nullable=False)
    benefit = Column(Text, nullable=False)
    priority = Column(String, nullable=False)  # Must Have, Should Have, Nice to Have
    story_points = Column(Integer, nullable=True)  # Fibonacci
    effort_estimation = Column(Integer, nullable=True)  # Fibonacci
    risk_estimation = Column(String, nullable=True)  # Low, Medium, High
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    epic = relationship("Epic", back_populates="user_stories")
    requirement = relationship("Requirement", back_populates="user_stories")
    acceptance_criteria = relationship("AcceptanceCriteria", back_populates="story", cascade="all, delete-orphan")
    tasks = relationship("Task", back_populates="story", cascade="all, delete-orphan")
    comments = relationship("Comment", back_populates="story", cascade="all, delete-orphan")
    refinements = relationship("StoryRefinement", back_populates="story", cascade="all, delete-orphan")


class AcceptanceCriteria(Base):
    __tablename__ = "acceptance_criteria"

    id = Column(Integer, primary_key=True, index=True)
    story_id = Column(Integer, ForeignKey("user_stories.id"), nullable=False)
    criteria = Column(Text, nullable=False)
    is_met = Column(Boolean, default=False)
    created_at = Column(DateTime, server_default=func.now())

    story = relationship("UserStory", back_populates="acceptance_criteria")


class Task(Base):
    __tablename__ = "tasks"

    id = Column(Integer, primary_key=True, index=True)
    story_id = Column(Integer, ForeignKey("user_stories.id"), nullable=False)
    description = Column(Text, nullable=False)
    status = Column(String, default="Todo")  # Todo, In Progress, Done
    created_at = Column(DateTime, server_default=func.now())

    story = relationship("UserStory", back_populates="tasks")


class Comment(Base):
    __tablename__ = "comments"

    id = Column(Integer, primary_key=True, index=True)
    story_id = Column(Integer, ForeignKey("user_stories.id"), nullable=False)
    author_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    text = Column(Text, nullable=False)
    created_at = Column(DateTime, server_default=func.now())

    story = relationship("UserStory", back_populates="comments")
    author = relationship("User", back_populates="comments")


class SprintPlan(Base):
    __tablename__ = "sprint_plans"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    name = Column(String, nullable=False)
    start_date = Column(DateTime, nullable=True)
    end_date = Column(DateTime, nullable=True)
    capacity = Column(Integer, default=20)  # Story points capacity
    status = Column(String, default="Planning")  # Planning, Active, Closed
    created_at = Column(DateTime, server_default=func.now())

    project = relationship("Project", back_populates="sprint_plans")


class StoryRefinement(Base):
    __tablename__ = "story_refinements"

    id = Column(Integer, primary_key=True, index=True)
    story_id = Column(Integer, ForeignKey("user_stories.id"), nullable=False)
    feedback = Column(Text, nullable=False)
    original_story = Column(Text, nullable=False)
    refined_story = Column(Text, nullable=False)
    created_at = Column(DateTime, server_default=func.now())

    story = relationship("UserStory", back_populates="refinements")


class AIRequest(Base):
    __tablename__ = "ai_requests"

    id = Column(Integer, primary_key=True, index=True)
    requirement_id = Column(Integer, ForeignKey("requirements.id"), nullable=False)
    request_type = Column(String, nullable=False)  # generate_stories, refine_story, etc.
    prompt = Column(Text, nullable=False)
    response = Column(Text, nullable=True)
    status = Column(String, default="Pending")  # Pending, Success, Error
    created_at = Column(DateTime, server_default=func.now())

    requirement = relationship("Requirement", back_populates="ai_requests")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    action = Column(String, nullable=False)
    details = Column(Text, nullable=True)
    created_at = Column(DateTime, server_default=func.now())

    user = relationship("User", back_populates="audit_logs")
