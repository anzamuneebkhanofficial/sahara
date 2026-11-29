-- ============================================================
-- SAHARA / PINKLY Humanitarian Platform — MySQL Database Schema
-- Execute in MySQL Workbench in the order shown below
-- ============================================================

CREATE DATABASE IF NOT EXISTS sahara_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE sahara_db;

-- 1. users (Volunteers & Donors)
CREATE TABLE IF NOT EXISTS users (
  id            CHAR(36)      NOT NULL,
  name          VARCHAR(150)  NOT NULL,
  email         VARCHAR(255)  NOT NULL,
  password_hash VARCHAR(255)  NOT NULL,
  phone         VARCHAR(30)   NULL,
  bio           TEXT          NULL,
  avatar_url    VARCHAR(500)  NULL,
  avatar_public_id VARCHAR(255) NULL,
  city          VARCHAR(100)  NULL,
  is_verified   TINYINT(1)    NOT NULL DEFAULT 0,
  account_status ENUM('ACTIVE','SUSPENDED') NOT NULL DEFAULT 'ACTIVE',
  cases_count   INT           NOT NULL DEFAULT 0,
  email_verify_token    VARCHAR(255) NULL,
  email_verify_expires  DATETIME     NULL,
  reset_password_token  VARCHAR(255) NULL,
  reset_password_expires DATETIME   NULL,
  created_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  INDEX idx_users_account_status (account_status),
  INDEX idx_users_city (city),
  INDEX idx_users_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. organizations (NGOs & Welfare Agencies)
CREATE TABLE IF NOT EXISTS organizations (
  id            CHAR(36)      NOT NULL,
  name          VARCHAR(200)  NOT NULL,
  email         VARCHAR(255)  NOT NULL,
  password_hash VARCHAR(255)  NOT NULL,
  phone         VARCHAR(30)   NULL,
  description   TEXT          NULL,
  website       VARCHAR(300)  NULL,
  logo_url      VARCHAR(500)  NULL,
  logo_public_id VARCHAR(255) NULL,
  city          VARCHAR(100)  NULL,
  address       TEXT          NULL,
  registration_number VARCHAR(100) NULL,
  category      VARCHAR(100)  NULL,
  is_verified   TINYINT(1)    NOT NULL DEFAULT 0,
  account_status ENUM('ACTIVE','SUSPENDED','PENDING') NOT NULL DEFAULT 'PENDING',
  email_verify_token    VARCHAR(255) NULL,
  email_verify_expires  DATETIME     NULL,
  reset_password_token  VARCHAR(255) NULL,
  reset_password_expires DATETIME   NULL,
  created_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  UNIQUE KEY uq_organizations_email (email),
  INDEX idx_org_account_status (account_status),
  INDEX idx_org_city (city),
  INDEX idx_org_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. cases (Submitted Humanitarian Cases)
CREATE TABLE IF NOT EXISTS cases (
  id              CHAR(36)      NOT NULL,
  title           VARCHAR(300)  NOT NULL,
  public_name     VARCHAR(200)  NOT NULL,
  category      ENUM('Medical','Education','Family Support','Disability Aid','Emergency','Livelihood','Debt Relief','Food & Ration') NOT NULL,
  city            VARCHAR(100)  NOT NULL,
  area            VARCHAR(150)  NULL,
  full_address    TEXT          NULL,
  story           TEXT          NOT NULL,
  status          ENUM('DRAFT','PENDING_REVIEW','NEEDS_MORE_INFO','VERIFIED','PUBLISHED','REJECTED','FLAGGED','CLOSED')
                                NOT NULL DEFAULT 'PENDING_REVIEW',
  target_amount   DECIMAL(12,2) NULL,
  raised_amount   DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  source_video_url TEXT          NULL,
  video_platform  VARCHAR(50)   NULL,
  volunteer_id    CHAR(36)      NOT NULL,
  verified_by_admin TINYINT(1)  NOT NULL DEFAULT 0,
  verified_at     DATETIME      NULL,
  published_at    DATETIME      NULL,
  closed_at       DATETIME      NULL,
  admin_feedback  TEXT          NULL,
  created_at      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  FOREIGN KEY fk_cases_volunteer (volunteer_id)
    REFERENCES users(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX idx_cases_status (status),
  INDEX idx_cases_category (category),
  INDEX idx_cases_city (city),
  INDEX idx_cases_volunteer_id (volunteer_id),
  INDEX idx_cases_published_at (published_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. case_media (Cloudinary Media)
CREATE TABLE IF NOT EXISTS case_media (
  id            CHAR(36)      NOT NULL,
  case_id       CHAR(36)      NOT NULL,
  url           VARCHAR(500)  NOT NULL,
  public_id     VARCHAR(255)  NOT NULL,
  resource_type ENUM('image','video','document') NOT NULL DEFAULT 'image',
  format        VARCHAR(20)   NULL,
  file_size     INT           NULL,
  display_order INT           NOT NULL DEFAULT 0,
  created_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  FOREIGN KEY fk_media_case (case_id)
    REFERENCES cases(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_media_case_id (case_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. case_private_data (Confidential Beneficiary Information)
CREATE TABLE IF NOT EXISTS case_private_data (
  id                   CHAR(36)     NOT NULL,
  case_id              CHAR(36)     NOT NULL,
  beneficiary_name     VARCHAR(200) NULL,
  beneficiary_cnic     VARCHAR(20)  NULL,
  beneficiary_phone    VARCHAR(30)  NULL,
  representative_name  VARCHAR(200) NULL,
  representative_phone VARCHAR(30)  NULL,
  consent_granted      TINYINT(1)   NOT NULL DEFAULT 1,
  consent_date         DATETIME     NULL,
  consent_type         VARCHAR(200) NULL,
  internal_notes       TEXT         NULL,
  created_at           DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at           DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  UNIQUE KEY uq_private_case_id (case_id),
  FOREIGN KEY fk_private_case (case_id)
    REFERENCES cases(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. case_private_documents (Verification Identity Documents)
CREATE TABLE IF NOT EXISTS case_private_documents (
  id              CHAR(36)     NOT NULL,
  case_id         CHAR(36)     NOT NULL,
  label           VARCHAR(200) NOT NULL,
  url             VARCHAR(500) NOT NULL,
  public_id       VARCHAR(255) NOT NULL,
  document_type   VARCHAR(100) NOT NULL,
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  FOREIGN KEY fk_doc_case (case_id)
    REFERENCES cases(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_doc_case_id (case_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. case_needs (Itemized Costs)
CREATE TABLE IF NOT EXISTS case_needs (
  id          CHAR(36)      NOT NULL,
  case_id     CHAR(36)      NOT NULL,
  item        VARCHAR(300)  NOT NULL,
  cost        DECIMAL(12,2) NOT NULL,
  display_order INT         NOT NULL DEFAULT 0,

  PRIMARY KEY (id),
  FOREIGN KEY fk_needs_case (case_id)
    REFERENCES cases(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_needs_case_id (case_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. case_updates (Case Updates)
CREATE TABLE IF NOT EXISTS case_updates (
  id          CHAR(36)     NOT NULL,
  case_id     CHAR(36)     NOT NULL,
  title       VARCHAR(300) NOT NULL,
  body        TEXT         NOT NULL,
  author_id   CHAR(36)     NULL,
  author_name VARCHAR(150) NOT NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  FOREIGN KEY fk_updates_case (case_id)
    REFERENCES cases(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_updates_case_id (case_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. verification_records (Admin decisions)
CREATE TABLE IF NOT EXISTS verification_records (
  id                       CHAR(36)    NOT NULL,
  case_id                  CHAR(36)    NOT NULL,
  decision                 ENUM('APPROVED','REJECTED','NEEDS_MORE_INFO','SUSPENDED') NOT NULL,
  reason                   TEXT        NOT NULL,
  cnic_verified            TINYINT(1)  NOT NULL DEFAULT 0,
  phone_verified           TINYINT(1)  NOT NULL DEFAULT 0,
  bills_checked            TINYINT(1)  NOT NULL DEFAULT 0,
  video_verified_authentic TINYINT(1)  NOT NULL DEFAULT 0,
  local_witness_contacted  TINYINT(1)  NOT NULL DEFAULT 0,
  internal_notes           TEXT        NULL,
  created_at               DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  FOREIGN KEY fk_ver_case (case_id)
    REFERENCES cases(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_ver_case_id (case_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. reports (Abuse / Fraud Reports)
CREATE TABLE IF NOT EXISTS reports (
  id              CHAR(36)     NOT NULL,
  case_id         CHAR(36)     NOT NULL,
  reporter_name   VARCHAR(150) NOT NULL DEFAULT 'Anonymous',
  reporter_email  VARCHAR(255) NULL,
  category        ENUM('staged_video','misleading_details','funds_collected_elsewhere','impersonation','inappropriate_content','other') NOT NULL,
  description     TEXT         NOT NULL,
  status          ENUM('PENDING','RESOLVED','DISMISSED') NOT NULL DEFAULT 'PENDING',
  resolution_note TEXT         NULL,
  resolved_at     DATETIME     NULL,
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  FOREIGN KEY fk_report_case (case_id)
    REFERENCES cases(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_reports_case_id (case_id),
  INDEX idx_reports_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. audit_logs (Activity Audit Trail)
CREATE TABLE IF NOT EXISTS audit_logs (
  id               CHAR(36)     NOT NULL,
  action           VARCHAR(100) NOT NULL,
  performed_by     VARCHAR(255) NOT NULL,
  performed_by_role ENUM('ADMIN','VOLUNTEER','ORGANIZATION','SYSTEM') NOT NULL,
  target_type      VARCHAR(50)  NOT NULL,
  target_id        VARCHAR(100) NOT NULL,
  details          TEXT         NULL,
  ip_address       VARCHAR(45)  NULL,
  created_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  INDEX idx_audit_action (action),
  INDEX idx_audit_target (target_type, target_id),
  INDEX idx_audit_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. refresh_tokens (JWT Rotation Store)
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id          CHAR(36)     NOT NULL,
  user_id     CHAR(36)     NULL,
  org_id      CHAR(36)     NULL,
  token_hash  VARCHAR(255) NOT NULL,
  user_agent  TEXT         NULL,
  ip_address  VARCHAR(45)  NULL,
  expires_at  DATETIME     NOT NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  INDEX idx_rt_token_hash (token_hash),
  INDEX idx_rt_user_id (user_id),
  INDEX idx_rt_org_id (org_id),
  INDEX idx_rt_expires_at (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
