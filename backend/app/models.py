
from datetime import datetime

from sqlalchemy import (
    String,
    Text,
    Boolean,
    DateTime,
    ForeignKey,
    Integer,
    JSON,
    Numeric,
)
from sqlalchemy.dialects.mysql import BIGINT, DATETIME
from sqlalchemy.ext.compiler import compiles
from sqlalchemy.types import TypeDecorator
from sqlalchemy.sql.expression import FunctionElement
from sqlalchemy.orm import Mapped, mapped_column, relationship, synonym

from app.database import Base


# MySQL uses BIGINT UNSIGNED keys; SQLite only auto-increments INTEGER keys.
BigId = BIGINT(unsigned=True).with_variant(Integer, "sqlite")
Timestamp = DateTime().with_variant(DATETIME(fsp=6), "mysql", "mariadb")


class current_ts(FunctionElement):
    type = DateTime()
    inherit_cache = True


@compiles(current_ts)
def _current_ts_default(element, compiler, **kw):
    return "CURRENT_TIMESTAMP"


@compiles(current_ts, "mysql")
@compiles(current_ts, "mariadb")
def _current_ts_mysql(element, compiler, **kw):
    return "CURRENT_TIMESTAMP(6)"


class DbEnum(TypeDecorator):
    """The database stores upper-case values (see its CHECK constraints);
    the application keeps using its own lower-case names."""

    impl = String
    cache_ok = True

    def __init__(self, length, aliases=()):
        super().__init__(length)
        self.aliases = tuple(aliases)  # (application name, database name)

    def process_bind_param(self, value, dialect):
        if value is None:
            return None
        return dict(self.aliases).get(value.lower(), value.upper())

    def process_result_value(self, value, dialect):
        if value is None:
            return None
        reverse = {}
        for app, db in self.aliases:
            reverse.setdefault(db, app)
        return reverse.get(value.upper(), value.lower())


# The database calls an officer "DEPARTMENT".
Role = DbEnum(20, aliases=[("officer", "DEPARTMENT")])
# The database has no "HIGH" level, so high is saved as URGENT.
Urgency = DbEnum(10, aliases=[("urgent", "URGENT"), ("high", "URGENT")])


# --------------------------------------------------
# USERS
# --------------------------------------------------

class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(
        "user_id", BigId, primary_key=True, autoincrement=True
    )
    full_name: Mapped[str] = mapped_column(String(100), nullable=False)
    email: Mapped[str] = mapped_column(String(254), unique=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(Role, nullable=False)

    department_id: Mapped[int | None] = mapped_column(
        BigId,
        ForeignKey("departments.department_id"),
        nullable=True,
    )

    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    email_verified: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    student_id = synonym("roll_number")
    roll_number: Mapped[str | None] = mapped_column(String(30), nullable=True)
    class_name: Mapped[str | None] = mapped_column(String(100), nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        Timestamp,
        nullable=False,
        server_default=current_ts(),
    )
    updated_at: Mapped[datetime] = mapped_column(
        Timestamp,
        nullable=False,
        server_default=current_ts(),
        onupdate=current_ts(),
    )

    department = relationship("Department", back_populates="officers")
    cases = relationship("StudentCase", back_populates="student")
    assigned_requests = relationship(
        "DepartmentRequest",
        back_populates="assigned_officer",
        foreign_keys="DepartmentRequest.assigned_to",
    )
    updates = relationship("RequestUpdate", back_populates="user")
    notifications = relationship("Notification", back_populates="user")
    attachments = relationship("Attachment", back_populates="uploader")
    consents = relationship("RequestConsent", back_populates="student")
    audit_logs = relationship("AuditLog", back_populates="user")
    refresh_tokens = relationship("RefreshToken", back_populates="user")


# --------------------------------------------------
# DEPARTMENTS
# --------------------------------------------------

class Department(Base):
    __tablename__ = "departments"

    id: Mapped[int] = mapped_column(
        "department_id", BigId, primary_key=True, autoincrement=True
    )
    name: Mapped[str] = mapped_column("department_name", String(100), nullable=False)
    code: Mapped[str] = mapped_column(
        "department_code", String(20), unique=True, nullable=False
    )
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    created_at: Mapped[datetime] = mapped_column(
        Timestamp, nullable=False, server_default=current_ts()
    )

    officers = relationship(
        "User",
        back_populates="department",
        foreign_keys="User.department_id",
    )
    rules = relationship("DepartmentRule", back_populates="department")
    requests = relationship("DepartmentRequest", back_populates="department")
    concerns = relationship("CaseConcern", back_populates="department")


# --------------------------------------------------
# STUDENT CASES
# --------------------------------------------------

class StudentCase(Base):
    __tablename__ = "student_cases"

    id: Mapped[int] = mapped_column(
        "case_id", BigId, primary_key=True, autoincrement=True
    )
    student_id: Mapped[int] = mapped_column(
        BigId,
        ForeignKey("users.user_id"),
        nullable=False,
    )
    case_number: Mapped[str] = mapped_column(
        String(30), unique=True, nullable=False
    )
    original_concern: Mapped[str] = mapped_column(
        "original_message", Text, nullable=False
    )
    ai_summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    overall_status: Mapped[str] = mapped_column(String(30), nullable=False)

    student_confirmed_at: Mapped[datetime | None] = mapped_column(
        Timestamp, nullable=True
    )

    created_at: Mapped[datetime] = mapped_column(
        Timestamp, nullable=False, server_default=current_ts()
    )
    updated_at: Mapped[datetime] = mapped_column(
        Timestamp,
        nullable=False,
        server_default=current_ts(),
        onupdate=current_ts(),
    )

    student = relationship("User", back_populates="cases")
    concerns = relationship("CaseConcern", back_populates="case")
    requests = relationship("DepartmentRequest", back_populates="case")
    conversations = relationship("AIConversation", back_populates="case")
    attachments = relationship("Attachment", back_populates="case")


# --------------------------------------------------
# CASE CONCERNS
# --------------------------------------------------

class CaseConcern(Base):
    __tablename__ = "case_concerns"

    id: Mapped[int] = mapped_column(
        "concern_id", BigId, primary_key=True, autoincrement=True
    )
    case_id: Mapped[int] = mapped_column(
        BigId,
        ForeignKey("student_cases.case_id"),
        nullable=False,
    )
    title: Mapped[str] = mapped_column(
        "concern_category", String(80), nullable=False
    )
    description: Mapped[str] = mapped_column(
        "concern_description", Text, nullable=False
    )
    recommended_department_id: Mapped[int] = mapped_column(
        BigId,
        ForeignKey("departments.department_id"),
        nullable=False,
    )
    confidence_score: Mapped[float | None] = mapped_column(
        Numeric(5, 2), nullable=True
    )
    routing_reason: Mapped[str | None] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        Timestamp, nullable=False, server_default=current_ts()
    )

    case = relationship("StudentCase", back_populates="concerns")
    department = relationship("Department", back_populates="concerns")
    request_links = relationship("RequestConcern", back_populates="concern")


# --------------------------------------------------
# DEPARTMENT RULES
# --------------------------------------------------

class DepartmentRule(Base):
    __tablename__ = "department_rules"

    id: Mapped[int] = mapped_column(
        "rule_id", BigId, primary_key=True, autoincrement=True
    )
    department_id: Mapped[int] = mapped_column(
        BigId,
        ForeignKey("departments.department_id"),
        nullable=False,
    )
    concern_category: Mapped[str] = mapped_column(String(80), nullable=False)

    required_fields: Mapped[dict | list | None] = mapped_column(JSON, nullable=True)
    required_documents: Mapped[dict | list | None] = mapped_column(JSON, nullable=True)
    routing_keywords: Mapped[dict | list | None] = mapped_column(JSON, nullable=True)

    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    created_at: Mapped[datetime] = mapped_column(
        Timestamp, nullable=False, server_default=current_ts()
    )
    updated_at: Mapped[datetime] = mapped_column(
        Timestamp,
        nullable=False,
        server_default=current_ts(),
        onupdate=current_ts(),
    )

    department = relationship("Department", back_populates="rules")


# --------------------------------------------------
# DEPARTMENT REQUESTS
# --------------------------------------------------

class DepartmentRequest(Base):
    __tablename__ = "department_requests"

    id: Mapped[int] = mapped_column(
        "request_id", BigId, primary_key=True, autoincrement=True
    )
    case_id: Mapped[int] = mapped_column(
        BigId,
        ForeignKey("student_cases.case_id"),
        nullable=False,
    )
    department_id: Mapped[int] = mapped_column(
        BigId,
        ForeignKey("departments.department_id"),
        nullable=False,
    )

    request_number: Mapped[str] = mapped_column(
        String(30), unique=True, nullable=False
    )
    request_summary: Mapped[str] = mapped_column(Text, nullable=False)
    shared_information: Mapped[dict | list] = mapped_column(JSON, nullable=False)
    status: Mapped[str] = mapped_column(String(30), nullable=False)

    assigned_to: Mapped[int | None] = mapped_column(
        BigId,
        ForeignKey("users.user_id"),
        nullable=True,
    )

    submitted_at: Mapped[datetime] = mapped_column(
        Timestamp, nullable=False, server_default=current_ts()
    )
    updated_at: Mapped[datetime] = mapped_column(
        Timestamp,
        nullable=False,
        server_default=current_ts(),
        onupdate=current_ts(),
    )

    version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    urgency: Mapped[str] = mapped_column(Urgency, nullable=False)
    due_at: Mapped[datetime | None] = mapped_column(Timestamp, nullable=True)

    # Compatibility aliases for existing code
    created_at = synonym("submitted_at")
    assigned_officer_id = synonym("assigned_to")
    approved_info = synonym("shared_information")
    priority = synonym("urgency")
    concern_description = synonym("request_summary")
    target_date = synonym("due_at")

    case = relationship("StudentCase", back_populates="requests")
    department = relationship("Department", back_populates="requests")
    assigned_officer = relationship(
        "User",
        back_populates="assigned_requests",
        foreign_keys=[assigned_to],
    )
    updates = relationship("RequestUpdate", back_populates="request")
    concern_links = relationship("RequestConcern", back_populates="request")
    consents = relationship("RequestConsent", back_populates="request")
    attachments = relationship("Attachment", back_populates="request")


# --------------------------------------------------
# REQUEST-CONCERN ASSOCIATION
# --------------------------------------------------

class RequestConcern(Base):
    __tablename__ = "request_concerns"

    request_id: Mapped[int] = mapped_column(
        BigId,
        ForeignKey("department_requests.request_id"),
        primary_key=True,
    )
    concern_id: Mapped[int] = mapped_column(
        BigId,
        ForeignKey("case_concerns.concern_id"),
        primary_key=True,
    )
    case_id: Mapped[int] = mapped_column(
        BigId,
        ForeignKey("student_cases.case_id"),
        nullable=False,
    )

    request = relationship("DepartmentRequest", back_populates="concern_links")
    concern = relationship("CaseConcern", back_populates="request_links")
    case = relationship("StudentCase")


# --------------------------------------------------
# REQUEST CONSENTS
# --------------------------------------------------

class RequestConsent(Base):
    __tablename__ = "request_consents"

    id: Mapped[int] = mapped_column(
        "consent_id", BigId, primary_key=True, autoincrement=True
    )
    request_id: Mapped[int] = mapped_column(
        BigId,
        ForeignKey("department_requests.request_id"),
        nullable=False,
    )
    case_id: Mapped[int] = mapped_column(
        BigId,
        ForeignKey("student_cases.case_id"),
        nullable=False,
    )
    student_id: Mapped[int] = mapped_column(
        BigId,
        ForeignKey("users.user_id"),
        nullable=False,
    )

    approved_information: Mapped[dict | list] = mapped_column(JSON, nullable=False)
    consent_given: Mapped[bool] = mapped_column(Boolean, nullable=False)
    policy_version: Mapped[str | None] = mapped_column(String(40), nullable=True)

    consented_at: Mapped[datetime] = mapped_column(
        Timestamp, nullable=False, server_default=current_ts()
    )

    request = relationship("DepartmentRequest", back_populates="consents")
    case = relationship("StudentCase")
    student = relationship("User", back_populates="consents")


# --------------------------------------------------
# REQUEST UPDATES
# --------------------------------------------------

class RequestUpdate(Base):
    __tablename__ = "request_updates"

    id: Mapped[int] = mapped_column(
        "update_id", BigId, primary_key=True, autoincrement=True
    )
    request_id: Mapped[int] = mapped_column(
        BigId,
        ForeignKey("department_requests.request_id"),
        nullable=False,
    )
    updated_by: Mapped[int] = mapped_column(
        BigId,
        ForeignKey("users.user_id"),
        nullable=False,
    )

    old_status: Mapped[str | None] = mapped_column(String(30), nullable=True)
    new_status: Mapped[str | None] = mapped_column(String(30), nullable=True)
    update_message: Mapped[str] = mapped_column(Text, nullable=False)

    created_at: Mapped[datetime] = mapped_column(
        Timestamp, nullable=False, server_default=current_ts()
    )

    actor_id = synonym("updated_by")
    detail = synonym("update_message")

    request = relationship("DepartmentRequest", back_populates="updates")
    user = relationship("User", back_populates="updates")


# --------------------------------------------------
# NOTIFICATIONS
# --------------------------------------------------

class Notification(Base):
    __tablename__ = "notifications"

    id: Mapped[int] = mapped_column(
        "notification_id", BigId, primary_key=True, autoincrement=True
    )
    user_id: Mapped[int] = mapped_column(
        BigId,
        ForeignKey("users.user_id"),
        nullable=False,
    )
    request_id: Mapped[int | None] = mapped_column(
        BigId,
        ForeignKey("department_requests.request_id"),
        nullable=True,
    )

    title: Mapped[str] = mapped_column(String(150), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    is_read: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    created_at: Mapped[datetime] = mapped_column(
        Timestamp, nullable=False, server_default=current_ts()
    )

    body = synonym("message")

    user = relationship("User", back_populates="notifications")
    request = relationship("DepartmentRequest")


# --------------------------------------------------
# ATTACHMENTS
# --------------------------------------------------

class Attachment(Base):
    __tablename__ = "attachments"

    id: Mapped[int] = mapped_column(
        "attachment_id", BigId, primary_key=True, autoincrement=True
    )
    case_id: Mapped[int] = mapped_column(
        BigId,
        ForeignKey("student_cases.case_id"),
        nullable=False,
    )
    request_id: Mapped[int | None] = mapped_column(
        BigId,
        ForeignKey("department_requests.request_id"),
        nullable=True,
    )
    uploaded_by: Mapped[int] = mapped_column(
        BigId,
        ForeignKey("users.user_id"),
        nullable=False,
    )

    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    storage_key: Mapped[str] = mapped_column(String(500), unique=True, nullable=False)
    mime_type: Mapped[str] = mapped_column(String(100), nullable=False)
    file_size: Mapped[int] = mapped_column(BigId, nullable=False)

    created_at: Mapped[datetime] = mapped_column(
        Timestamp, nullable=False, server_default=current_ts()
    )

    filename = synonym("original_filename")
    storage_path = synonym("storage_key")
    content_type = synonym("mime_type")
    size_bytes = synonym("file_size")

    case = relationship("StudentCase", back_populates="attachments")
    request = relationship("DepartmentRequest", back_populates="attachments")
    uploader = relationship("User", back_populates="attachments")


# --------------------------------------------------
# AUDIT LOGS
# --------------------------------------------------

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id: Mapped[int] = mapped_column(
        "audit_id", BigId, primary_key=True, autoincrement=True
    )
    user_id: Mapped[int | None] = mapped_column(
        BigId,
        ForeignKey("users.user_id"),
        nullable=True,
    )

    action: Mapped[str] = mapped_column(String(100), nullable=False)
    entity_type: Mapped[str] = mapped_column(String(80), nullable=False)
    entity_id: Mapped[int | None] = mapped_column(
        BigId, nullable=True
    )
    details: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    ip_address: Mapped[str | None] = mapped_column(String(45), nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        Timestamp, nullable=False, server_default=current_ts()
    )

    actor_id = synonym("user_id")
    detail = synonym("details")

    user = relationship("User", back_populates="audit_logs")


# --------------------------------------------------
# AI CONVERSATIONS
# --------------------------------------------------

class AIConversation(Base):
    __tablename__ = "ai_conversations"

    id: Mapped[int] = mapped_column(
        "conversation_id", BigId, primary_key=True, autoincrement=True
    )
    case_id: Mapped[int] = mapped_column(
        BigId,
        ForeignKey("student_cases.case_id"),
        nullable=False,
    )
    sender_type: Mapped[str] = mapped_column(String(20), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)

    created_at: Mapped[datetime] = mapped_column(
        Timestamp, nullable=False, server_default=current_ts()
    )

    case = relationship("StudentCase", back_populates="conversations")


# --------------------------------------------------
# REFRESH TOKENS
# --------------------------------------------------

class RefreshToken(Base):
    __tablename__ = "refresh_tokens"

    id: Mapped[int] = mapped_column(
        "token_id", BigId, primary_key=True, autoincrement=True
    )
    user_id: Mapped[int] = mapped_column(
        BigId,
        ForeignKey("users.user_id"),
        nullable=False,
    )
    token_hash: Mapped[str] = mapped_column(
        String(255), unique=True, nullable=False
    )
    expires_at: Mapped[datetime] = mapped_column(Timestamp, nullable=False)
    revoked_at: Mapped[datetime | None] = mapped_column(Timestamp, nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        Timestamp, nullable=False, server_default=current_ts()
    )

    user = relationship("User", back_populates="refresh_tokens")

