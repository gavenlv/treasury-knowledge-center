-- Bilingual content: optional Chinese overlays for catalogs, lessons, questions and certifications.

ALTER TABLE tracks ADD COLUMN name_zh VARCHAR(80);
ALTER TABLE tracks ADD COLUMN tagline_zh VARCHAR(160);
ALTER TABLE tracks ADD COLUMN description_zh VARCHAR;

ALTER TABLE modules ADD COLUMN title_zh VARCHAR(120);
ALTER TABLE modules ADD COLUMN summary_zh VARCHAR;
ALTER TABLE modules ADD COLUMN description_zh VARCHAR;
ALTER TABLE modules ADD COLUMN outcomes_zh_text VARCHAR;

ALTER TABLE lessons ADD COLUMN title_zh VARCHAR(160);
ALTER TABLE lessons ADD COLUMN subtitle_zh VARCHAR(240);
ALTER TABLE lessons ADD COLUMN content_md_zh VARCHAR;
ALTER TABLE lessons ADD COLUMN video_title_zh VARCHAR(200);
ALTER TABLE lessons ADD COLUMN video_summary_zh VARCHAR;
ALTER TABLE lessons ADD COLUMN key_takeaways_zh_text VARCHAR;

ALTER TABLE certifications ADD COLUMN title_zh VARCHAR(160);
ALTER TABLE certifications ADD COLUMN description_zh VARCHAR;

ALTER TABLE questions ADD COLUMN prompt_zh VARCHAR;
ALTER TABLE questions ADD COLUMN options_zh_text VARCHAR;
ALTER TABLE questions ADD COLUMN explanation_zh VARCHAR;
