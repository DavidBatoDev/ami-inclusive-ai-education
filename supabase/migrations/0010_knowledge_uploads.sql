-- Knowledge uploads: files up to 25 MB (PDF, DOCX, PPTX, Markdown, text).
update storage.buckets set file_size_limit = 26214400 where id = 'knowledge';
