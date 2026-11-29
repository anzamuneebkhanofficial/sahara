-- ==============================================================================
-- SAHARA / PINKLY PLATFORM — Database Migration 02
-- Purpose: 
--   1. Add dedicated `full_address` column to `cases` table for exact street/landmark
--   2. Expand `source_video_url` to `TEXT` to support unlimited multi-URL lists (TikTok, Reels, etc.)
--
-- How to run:
--   Open MySQL Workbench -> Open this file -> Click Execute (Ctrl + Shift + Enter)
-- ==============================================================================

USE sahara_db;

-- 1. Add dedicated full_address column if not exists
SET @full_address_exists = (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'cases'
    AND COLUMN_NAME = 'full_address'
);
SET @add_full_address = IF(
  @full_address_exists = 0,
  'ALTER TABLE cases ADD COLUMN full_address TEXT NULL AFTER area',
  'SELECT 1'
);
PREPARE add_full_address_statement FROM @add_full_address;
EXECUTE add_full_address_statement;
DEALLOCATE PREPARE add_full_address_statement;

-- 2. Expand source_video_url to TEXT for multi-URL support
ALTER TABLE cases 
  MODIFY COLUMN source_video_url TEXT NULL COMMENT 'Newline-separated or JSON list of viral social media evidence URLs';

-- 3. Verify column structure in MySQL Workbench
DESCRIBE cases;

-- ==============================================================================
-- Migration 02 Complete!
-- ==============================================================================
ALTER TABLE cases MODIFY COLUMN category ENUM('Medical','Education','Family Support','Disability Aid','Emergency','Livelihood','Debt Relief','Food & Ration') NOT NULL;