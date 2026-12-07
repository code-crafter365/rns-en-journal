-- Sample content for a fresh CMS (npm run setup -- --sample). Replace everything via the CMS.

INSERT INTO categories (id, slug, name, sort_order) VALUES
 (1, 'social-science', 'Social Science', 1),
 (2, 'natural-science', 'Natural Science', 2);

INSERT INTO journals (id, slug, name, description, issn, sort_order, category_id) VALUES
 (1, 'sociology', 'Journal of Sociology', 'Sample aims and scope.', NULL, 1, 1),
 (2, 'economics', 'Journal of Economics', 'Sample aims and scope.', NULL, 2, 1),
 (3, 'education', 'Journal of Education', 'Sample aims and scope.', NULL, 3, 1),
 (4, 'biology', 'Journal of Biology', 'Sample aims and scope.', NULL, 4, 2),
 (5, 'chemistry', 'Journal of Chemistry', 'Sample aims and scope.', NULL, 5, 2),
 (6, 'environmental-science', 'Journal of Environmental Science', 'Sample aims and scope.', NULL, 6, 2);

INSERT INTO issues (id, journal_id, volume, number, year, title, published_at) VALUES
 (1, 1, 1, 1, 2026, NULL, '2026-03-01'),
 (2, 2, 1, 1, 2026, NULL, '2026-04-01'),
 (3, 3, 1, 1, 2026, NULL, '2026-05-01'),
 (4, 4, 1, 1, 2026, NULL, '2026-06-01'),
 (5, 5, 1, 1, 2026, NULL, '2026-07-01'),
 (6, 6, 1, 1, 2026, NULL, '2026-08-01');

INSERT INTO articles (id, issue_id, title, authors, abstract, keywords, section, pages, views, published_at) VALUES
 (1, 1, 'Social Media Use and Civic Participation Among Young Adults', 'E. Ahmed, B. Silva', 'Sample abstract. Replace via the CMS.', 'sample', 'Research Articles', '1-12', 279, '2026-03-01'),
 (2, 1, 'Trust in Public Institutions After Economic Crises', 'M. Rahman', 'Sample abstract. Replace via the CMS.', 'sample', 'Research Articles', '13-24', 264, '2026-03-06'),
 (3, 1, 'Community Networks in Post-Disaster Recovery', 'B. Silva', 'Sample abstract. Replace via the CMS.', 'sample', 'Research Articles', '25-36', 227, '2026-03-11'),
 (4, 1, 'Ageing Populations and Rural Health Access', 'C. Petrov, C. Moreau', 'Sample abstract. Replace via the CMS.', 'sample', 'Research Articles', '37-48', 222, '2026-03-16'),
 (5, 2, 'Urban Migration and Informal Labour Markets', 'D. Petrov', 'Sample abstract. Replace via the CMS.', 'sample', 'Research Articles', '1-12', 327, '2026-04-01'),
 (6, 2, 'Microfinance and Women''s Entrepreneurship', 'B. Ahmed, B. Petrov, B. Moreau', 'Sample abstract. Replace via the CMS.', 'sample', 'Research Articles', '13-24', 73, '2026-04-06'),
 (7, 2, 'Remote Work and Household Division of Labour', 'P. Okafor, Y. Novak', 'Sample abstract. Replace via the CMS.', 'sample', 'Research Articles', '25-36', 297, '2026-04-11'),
 (8, 2, 'Cultural Heritage Tourism and Local Economies', 'Y. Tanaka, D. Haddad', 'Sample abstract. Replace via the CMS.', 'sample', 'Research Articles', '37-48', 195, '2026-04-16'),
 (9, 3, 'Gender Gaps in Higher Education Outcomes', 'Y. Silva', 'Sample abstract. Replace via the CMS.', 'sample', 'Research Articles', '1-12', 293, '2026-05-01'),
 (10, 3, 'Language Policy and Minority School Achievement', 'G. Ibrahim', 'Sample abstract. Replace via the CMS.', 'sample', 'Research Articles', '13-24', 353, '2026-05-06'),
 (11, 3, 'Digital Literacy in Low-Income Households', 'P. Mensah, R. Costa, M. Nguyen', 'Sample abstract. Replace via the CMS.', 'sample', 'Research Articles', '25-36', 132, '2026-05-11'),
 (12, 3, 'Teacher Training and Classroom Technology', 'H. Silva', 'Sample abstract. Replace via the CMS.', 'sample', 'Research Articles', '37-48', 299, '2026-05-16'),
 (13, 4, 'Seasonal Variation of Soil Microbial Communities', 'T. Ibrahim, L. Costa', 'Sample abstract. Replace via the CMS.', 'sample', 'Research Articles', '1-12', 152, '2026-06-01'),
 (14, 4, 'Antioxidant Properties of Native Medicinal Plants', 'C. Novak, T. Lindqvist, F. Mensah', 'Sample abstract. Replace via the CMS.', 'sample', 'Research Articles', '13-24', 82, '2026-06-06'),
 (15, 4, 'Heat Tolerance in Rice Cultivars Under Field Conditions', 'P. Rahman, C. Moreau', 'Sample abstract. Replace via the CMS.', 'sample', 'Research Articles', '25-36', 298, '2026-06-11'),
 (16, 4, 'Population Dynamics of Coastal Mangrove Crabs', 'L. Kowalski, S. Costa', 'Sample abstract. Replace via the CMS.', 'sample', 'Research Articles', '37-48', 40, '2026-06-16'),
 (17, 5, 'Photocatalytic Degradation of Dyes Using Doped TiO2', 'J. Ibrahim', 'Sample abstract. Replace via the CMS.', 'sample', 'Research Articles', '1-12', 361, '2026-07-01'),
 (18, 5, 'Thermal Properties of Bio-based Composite Materials', 'C. Rahman, K. Costa, K. Ahmed', 'Sample abstract. Replace via the CMS.', 'sample', 'Research Articles', '13-24', 347, '2026-07-06'),
 (19, 5, 'Synthesis of Silver Nanoparticles from Plant Extracts', 'A. Costa, M. Tanaka', 'Sample abstract. Replace via the CMS.', 'sample', 'Research Articles', '25-36', 317, '2026-07-11'),
 (20, 5, 'Green Solvents for Natural Product Extraction', 'S. Rahman', 'Sample abstract. Replace via the CMS.', 'sample', 'Research Articles', '37-48', 116, '2026-07-16'),
 (21, 6, 'Groundwater Quality Assessment in Coastal Aquifers', 'E. Petrov, N. Ahmed', 'Sample abstract. Replace via the CMS.', 'sample', 'Research Articles', '1-12', 259, '2026-08-01'),
 (22, 6, 'Microplastic Distribution in River Sediments', 'F. Costa', 'Sample abstract. Replace via the CMS.', 'sample', 'Research Articles', '13-24', 210, '2026-08-06'),
 (23, 6, 'Air Pollution Exposure and Respiratory Health', 'J. Okafor, P. Moreau, J. Lindqvist', 'Sample abstract. Replace via the CMS.', 'sample', 'Research Articles', '25-36', 188, '2026-08-11'),
 (24, 6, 'Solar Radiation Trends Over the Last Three Decades', 'N. Petrov, E. Silva, F. Okafor', 'Sample abstract. Replace via the CMS.', 'sample', 'Research Articles', '37-48', 123, '2026-08-16');

INSERT INTO announcements (id, title, body, published_at) VALUES
 (1, 'Call for papers: Volume 2', 'Sample announcement text.', '2026-10-01'),
 (2, 'Volume 1, Issue 2 is now online', 'Sample announcement text.', '2026-09-01'),
 (3, 'Welcome to the new journal website', 'Sample announcement text.', '2026-03-01');

INSERT INTO pages (slug, title, body) VALUES
 ('about', 'About', 'Describe the publisher and its journals here.'),
 ('guidelines', 'Author Guidelines', 'Describe manuscript formatting and submission requirements here.'),
 ('editorial-board', 'Editorial Board', 'List editorial board members here.'),
 ('contact', 'Contact', 'Provide contact information here.');

INSERT INTO settings (key, value) VALUES
 ('site_title', 'Journal of Natural and Social Sciences'),
 ('site_description', 'A peer-reviewed, open-access journal publishing research in the natural and social sciences.'),
 ('reviewers_count', '24'),
 ('publisher_name', 'Sample Publisher'),
 ('publisher_address', '123 Example Street
Sample City 00000
Country'),
 ('publisher_email', 'info@example.org'),
 ('submission_email', 'submissions@example.org');

INSERT INTO board_members (id, role, name, job_title, email, sort_order) VALUES
 (1, 'chief', 'Prof. Sample Chief', 'Professor of Sociology, Example University', 'chief@example.org', 0),
 (2, 'editor', 'Dr. Sample Editor', 'Associate Professor of Biology, Example University', 'editor1@example.org', 1),
 (3, 'editor', 'Dr. Another Editor', 'Senior Lecturer in Economics, Example Institute', 'editor2@example.org', 2);
