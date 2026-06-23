from app.core.celery_app import celery_app
from app.core.database import SessionLocal
from app.repositories.repositories import (
    RequirementRepository, EpicRepository, UserStoryRepository,
    AcceptanceCriteriaRepository, TaskRepository, AIRequestRepository
)
from app.models.models import Epic, UserStory, AcceptanceCriteria, Task as TaskModel, AIRequest
from app.services.ai_service import ai_service
import logging

logger = logging.getLogger(__name__)

@celery_app.task(name="app.tasks.process_requirement_task")
def process_requirement_task(requirement_id: int):
    """
    Background worker task to generate Epics, Stories, Criteria, and Tasks from raw requirements.
    """
    logger.info(f"Starting story generation for requirement ID: {requirement_id}")
    db = SessionLocal()
    try:
        # 1. Fetch requirement
        requirement = RequirementRepository.get_by_id(db, req_id=requirement_id)
        if not requirement:
            logger.error(f"Requirement with ID {requirement_id} not found.")
            return False

        # Update status to processing
        RequirementRepository.update_status(db, requirement_id=requirement_id, status="Processing")

        # 2. Log AI request
        prompt = f"Title: {requirement.title}\nDescription: {requirement.description}"
        ai_req = AIRequest(
            requirement_id=requirement_id,
            request_type="generate_stories",
            prompt=prompt,
            status="Pending"
        )
        ai_req = AIRequestRepository.create(db, ai_req)

        # 3. Call AI Service
        epics_data = ai_service.generate_stories(requirement.title, requirement.description)
        
        # 4. Save response to AIRequest log
        AIRequestRepository.update(db, ai_req, response=str(epics_data), status="Success")

        # 5. Populate DB
        for epic_data in epics_data:
            # Create Epic
            epic = Epic(
                title=epic_data["title"],
                description=epic_data.get("description", ""),
                project_id=requirement.project_id
            )
            epic = EpicRepository.create(db, epic)

            # Create Stories inside Epic
            for story_data in epic_data.get("user_stories", []):
                story = UserStory(
                    epic_id=epic.id,
                    requirement_id=requirement.id,
                    role=story_data["role"],
                    goal=story_data["goal"],
                    benefit=story_data["benefit"],
                    priority=story_data.get("priority", "Should Have"),
                    story_points=story_data.get("story_points", 3),
                    effort_estimation=story_data.get("effort_estimation", 3),
                    risk_estimation=story_data.get("risk_estimation", "Medium")
                )
                story = UserStoryRepository.create(db, story)

                # Create Acceptance Criteria
                for ac_text in story_data.get("acceptance_criteria", []):
                    ac = AcceptanceCriteria(
                        story_id=story.id,
                        criteria=ac_text,
                        is_met=False
                    )
                    AcceptanceCriteriaRepository.create(db, ac)

                # Create Tasks
                for t_text in story_data.get("tasks", []):
                    task = TaskModel(
                        story_id=story.id,
                        description=t_text,
                        status="Todo"
                    )
                    TaskRepository.create(db, task)

        # Mark requirement as completed
        RequirementRepository.update_status(db, requirement_id=requirement_id, status="Completed")
        db.commit()
        logger.info(f"Successfully processed requirement ID: {requirement_id}")
        return True

    except Exception as e:
        logger.exception(f"Error processing requirement ID {requirement_id}: {str(e)}")
        # Fail requirement status
        RequirementRepository.update_status(db, requirement_id=requirement_id, status="Failed")
        db.commit()
        return False
    finally:
        db.close()
