from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.repositories.repositories import ProjectRepository, EpicRepository, UserStoryRepository, AuditLogRepository
from app.schemas.schemas import ExportRequest
from app.models.models import User as UserModel, AuditLog
from app.api.deps import get_current_user
from app.services.export_service import export_service

router = APIRouter()

@router.post("/")
def export_project_stories(
    req: ExportRequest,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_user)
):
    project = ProjectRepository.get_by_id(db, project_id=req.project_id)
    if not project or project.owner_id != current_user.id:
        raise HTTPException(status_code=404, detail="Project not found")

    epics = EpicRepository.get_all_by_project(db, project_id=req.project_id)
    stories = UserStoryRepository.get_all_by_project(db, project_id=req.project_id)

    fmt = req.format.lower()
    
    AuditLogRepository.create(db, AuditLog(
        user_id=current_user.id,
        action="EXPORT_STORIES",
        details=f"Exported project stories in format: {fmt}"
    ))

    if fmt == "csv":
        stream = export_service.to_csv(project, epics, stories)
        filename = f"{project.name.replace(' ', '_')}_stories.csv"
        media_type = "text/csv"
    elif fmt == "excel":
        stream = export_service.to_excel(project, epics, stories)
        filename = f"{project.name.replace(' ', '_')}_stories.xlsx"
        media_type = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    elif fmt == "docx":
        stream = export_service.to_docx(project, epics, stories)
        filename = f"{project.name.replace(' ', '_')}_stories.docx"
        media_type = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    elif fmt == "pdf":
        stream = export_service.to_pdf(project, epics, stories)
        filename = f"{project.name.replace(' ', '_')}_stories.pdf"
        media_type = "application/pdf"
    else:
        raise HTTPException(status_code=400, detail="Invalid format specified. Must be csv, excel, docx, or pdf.")

    return StreamingResponse(
        stream,
        media_type=media_type,
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )
