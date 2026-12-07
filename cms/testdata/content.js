// Test content for the CMS (`npm run testdata`). All people, emails and titles are fictional.

export const categories = [
  { slug: 'social-science', name: 'Social Science' },
  { slug: 'natural-science', name: 'Natural Science' },
];

// color: issue cover colour. titles: 12 per journal (3 per issue, 4 issues).
export const journals = [
  { slug: 'economics', category: 'social-science', name: 'Journal of RNS University Economics', issn: '2950-1101', color: '#7a2e12',
    field: 'economics', keywords: ['economic policy', 'trade', 'growth', 'labour markets', 'public finance', 'development'],
    titles: [
      'Exchange Rate Volatility and Export Diversification in Small Open Economies',
      'Public Investment Multipliers During Periods of Fiscal Consolidation',
      'Household Savings Behaviour Under Rising Inflation Expectations',
      'The Role of Cooperative Banks in Rural Credit Markets',
      'Measuring Productivity Spillovers from Special Economic Zones',
      'Price Formation in Regional Agricultural Wholesale Markets',
      'Tax Compliance and Digital Payment Adoption Among Small Firms',
      'Energy Prices and Manufacturing Competitiveness: A Panel Analysis',
      'Labour Mobility Between the Formal and Informal Sectors',
      'Evaluating Minimum Wage Effects on Youth Employment',
      'Supply Chain Resilience After External Trade Shocks',
      'Foreign Direct Investment and Local Technology Absorption',
    ] },
  { slug: 'law', category: 'social-science', name: 'Journal of RNS University Law', issn: '2950-1102', color: '#3b2a6b',
    field: 'law', keywords: ['legal theory', 'arbitration', 'civil law', 'human rights', 'contract law', 'evidence'],
    titles: [
      'Study on the Recently Revised System of International Commercial Arbitration',
      'Evidentiary Standards for Fact-Finding in Criminal Proceedings',
      'The Legal Nature of Smart Contracts Under Civil Law Traditions',
      'Environmental Liability and the Polluter Pays Principle',
      'Judicial Review of Administrative Discretion: A Comparative Study',
      'Protection of Personal Data in Cross-Border Electronic Commerce',
      'Codification of Maritime Law and Regional Harmonisation',
      'Intellectual Property Rights in Publicly Funded Research',
      'Consumer Protection in Online Platform Contracts',
      'The Doctrine of Good Faith in Long-Term Supply Agreements',
      'Legal Frameworks for Renewable Energy Investment',
      'Mediation as an Alternative to Litigation in Family Disputes',
    ] },
  { slug: 'history', category: 'social-science', name: 'Journal of RNS University History and Philosophy', issn: '2950-1103', color: '#5a4a1e',
    field: 'history', keywords: ['historiography', 'archaeology', 'philosophy', 'cultural heritage', 'printing', 'ethics'],
    titles: [
      'The Thirteenth Century as the Golden Era of Metal Movable Type',
      'Trade Routes and Cultural Exchange in the Medieval Period',
      'Reinterpreting Ancient Tomb Murals Through Digital Imaging',
      'Classical Literature Describing an Ideal Society',
      'Philosophical Foundations of Early Modern Education Reform',
      'Archival Evidence on Seventeenth Century Agricultural Treatises',
      'Ceramic Production Techniques in the Late Dynastic Period',
      'Ethics of Responsibility in Contemporary Moral Philosophy',
      'Oral History and the Reconstruction of Village Life',
      'Astronomical Records and Calendar Reform in Pre-Modern Times',
      'The Evolution of Urban Planning in Historic Capitals',
      'Museum Collections as Sources for Material Culture Studies',
    ] },
  { slug: 'linguistics', category: 'social-science', name: 'Journal of RNS University Linguistics and Literature', issn: '2950-1104', color: '#1f4e5a',
    field: 'linguistics', keywords: ['syntax', 'corpus linguistics', 'translation', 'literary criticism', 'phonology', 'semantics'],
    titles: [
      'Analysis of Sentence Structure Based on Case Relations',
      'A Corpus Study of Loanwords in Technical Vocabulary',
      'Translation Strategies for Culture-Specific Expressions',
      'Narrative Voice in Twentieth Century Short Fiction',
      'Phonological Variation in Regional Dialects',
      'Machine-Assisted Annotation of Historical Texts',
      'Metaphor and Meaning in Classical Poetry',
      'Developing Vocabulary Lists for Second Language Learners',
      'Discourse Markers in Spoken Academic Language',
      'The Reception of Foreign Novels in Translation',
      'Compound Word Formation and Semantic Transparency',
      'Teaching Academic Writing in a Foreign Language',
    ] },
  { slug: 'mathematics', category: 'natural-science', name: 'Journal of RNS University Mathematics', issn: '2950-1201', color: '#0b3d91',
    field: 'mathematics', keywords: ['numerical analysis', 'differential equations', 'algebra', 'probability', 'optimization', 'topology'],
    titles: [
      'An Effective Spectral Collocation Method for Pantograph-Type Integro-Differential Equations',
      'Existence of Positive Solutions for Fractional Boundary Value Problems',
      'Stability Analysis of Delay Differential Equations with Impulses',
      'A Note on Finite Groups with Restricted Subgroup Structure',
      'Convergence of Iterative Methods for Monotone Variational Inequalities',
      'Wavelet Galerkin Schemes for Elliptic Problems on Irregular Domains',
      'Random Walks on Weighted Graphs and Their Hitting Times',
      'Fixed Point Theorems in Partially Ordered Metric Spaces',
      'High-Order Finite Difference Schemes for the Heat Equation',
      'Optimal Control of Epidemic Models with Vaccination',
      'Characterisations of Compactness in Generalised Topological Spaces',
      'Parameter Estimation for Stochastic Differential Equations',
    ] },
  { slug: 'physics', category: 'natural-science', name: 'Journal of RNS University Physics', issn: '2950-1202', color: '#1d3557',
    field: 'physics', keywords: ['condensed matter', 'optics', 'plasma', 'semiconductors', 'quantum', 'thin films'],
    titles: [
      'First-Principles Study of Electronic Properties of Doped Graphene',
      'Nonlinear Optical Response of Organic Thin Films',
      'Thermal Conductivity of Nanostructured Silicon Membranes',
      'Plasma Diagnostics Using Optical Emission Spectroscopy',
      'Band Gap Engineering in Perovskite Solar Absorbers',
      'Quantum Dot Photoluminescence at Low Temperatures',
      'Magnetic Anisotropy in Ultrathin Ferromagnetic Layers',
      'Simulation of Electron Transport in Short-Channel Transistors',
      'Laser Cooling Techniques for Neutral Atom Traps',
      'Acoustic Phonon Scattering in Two-Dimensional Materials',
      'Design of Broadband Antireflection Coatings',
      'Dielectric Properties of Ceramic Composites at Microwave Frequencies',
    ] },
  { slug: 'chemistry', category: 'natural-science', name: 'Journal of RNS University Chemistry', issn: '2950-1203', color: '#2a6f4e',
    field: 'chemistry', keywords: ['synthesis', 'catalysis', 'electrochemistry', 'polymers', 'spectroscopy', 'green chemistry'],
    titles: [
      'Synthesis of Ethylenediamine Tetramethylene Phosphonate and Its Flame Retardant Properties',
      'Direct Evaluation of Osmotic Coefficients of Electrolyte Solutions',
      'Photocatalytic Degradation of Dyes Using Doped Titanium Dioxide',
      'Green Solvents for the Extraction of Natural Products',
      'Electrochemical Sensors Based on Modified Carbon Electrodes',
      'Thermal Properties of Bio-Based Composite Materials',
      'Kinetics of Ester Hydrolysis in Mixed Aqueous Solvents',
      'Preparation of Silver Nanoparticles from Plant Extracts',
      'Zeolite Catalysts for Selective Hydrocarbon Cracking',
      'Spectroscopic Characterisation of Metal-Organic Frameworks',
      'Biodegradable Polymers from Agricultural Residues',
      'Recovery of Rare Earth Elements from Industrial Waste',
    ] },
  { slug: 'life-science', category: 'natural-science', name: 'Journal of RNS University Life Science', issn: '2950-1204', color: '#4a7c23',
    field: 'life science', keywords: ['genetics', 'ecology', 'microbiology', 'plant physiology', 'biotechnology', 'biodiversity'],
    titles: [
      'Heat Tolerance in Rice Cultivars Under Field Conditions',
      'Seasonal Variation of Soil Microbial Communities',
      'Genetic Diversity of Native Medicinal Plants',
      'Antibacterial Activity of Fermented Plant Extracts',
      'Population Dynamics of Migratory Birds in Coastal Wetlands',
      'Tissue Culture Propagation of Endangered Orchid Species',
      'Probiotic Strains Isolated from Traditional Fermented Foods',
      'Drought Response Genes in Maize Seedlings',
      'Pollinator Diversity in Mountain Meadow Ecosystems',
      'Enzyme Production by Thermophilic Bacteria',
      'Effects of Light Quality on Leafy Vegetable Growth',
      'DNA Barcoding of Freshwater Fish Species',
    ] },
  { slug: 'geo-science', category: 'natural-science', name: 'Journal of RNS University Geoenvironmental Science and Geology', issn: '2950-1205', color: '#7b4b2a',
    field: 'geoscience', keywords: ['climate', 'hydrology', 'geochemistry', 'sediments', 'remote sensing', 'geohazards'],
    titles: [
      'Determination of the Environmental Background of Heavy Metals in River Sediments',
      'Sensitivity of Cumulus Convection Schemes in Heavy Rainfall Simulations',
      'Onset and Retreat Dates of the Rainy Season and Their Circulation Links',
      'Palaeoclimatic Reconstruction from Fossil Leaf Size and Morphology',
      'Inventory and Assessment of Geosites in a Mountain National Park',
      'Groundwater Quality Assessment in Coastal Aquifers',
      'Landslide Susceptibility Mapping Using Remote Sensing Data',
      'Microplastic Distribution in River and Estuary Sediments',
      'Geochemistry of Granitic Intrusions and Associated Mineralisation',
      'Solar Radiation Trends Over the Last Three Decades',
      'Coastal Erosion Monitoring with Repeated Drone Surveys',
      'Air Pollution Exposure and Urban Heat Islands',
    ] },
  { slug: 'information-science', category: 'natural-science', name: 'Journal of RNS University Information Science', issn: '2950-1206', color: '#283593',
    field: 'information science', keywords: ['machine learning', 'networks', 'databases', 'computer vision', 'security', 'natural language processing'],
    titles: [
      'A Water Flow Forecasting Model Based on CNN-Transformer Networks',
      'Lightweight Object Detection for Embedded Vision Systems',
      'Query Optimisation in Distributed Column Stores',
      'Intrusion Detection Using Graph Neural Networks',
      'Text Classification for Low-Resource Languages',
      'Energy-Aware Scheduling in Wireless Sensor Networks',
      'Federated Learning with Non-Identically Distributed Data',
      'Optical Character Recognition for Historical Documents',
      'Blockchain-Based Integrity Verification for Medical Records',
      'Recommendation Systems for Digital Library Users',
      'Automatic Speech Recognition in Noisy Environments',
      'Software Defect Prediction with Ensemble Learning',
    ] },
];

// 4 issues per journal: [volume, number, year, published date]
export const issues = [
  [1, 1, 2024, '2024-06-15'],
  [2, 1, 2025, '2025-06-15'],
  [3, 1, 2026, '2026-03-15'],
  [3, 2, 2026, '2026-09-10'],
];

export const people = [
  'Anna Kovacs', 'Ben Okafor', 'Carlos Mendes', 'Daria Petrova', 'Elif Yilmaz', 'Farid Rahman', 'Grace Lin', 'Hiro Tanaka',
  'Ines Duarte', 'Jonas Berg', 'Kim Min Ji', 'Lara Novak', 'Mateo Rossi', 'Nadia Haddad', 'Omar Siddiqui', 'Priya Nair',
  'Quentin Leroy', 'Rosa Alvarez', 'Sven Larsen', 'Tara Singh', 'Uma Patel', 'Viktor Ivanov', 'Wen Zhao', 'Xenia Popescu',
  'Yusuf Demir', 'Zara Ahmed', 'Park Ji Hoon', 'Lee Su Min', 'Choi Young Ho', 'Nguyen Thi Lan', 'Ali Hassan', 'Eva Schmidt',
  'Mikko Virtanen', 'Leila Karimi', 'Tomas Novotny', 'Aiko Mori', 'David Cohen', 'Sara Lindqvist', 'Paulo Santos', 'Mei Chen',
];

export const board = [
  { role: 'chief', name: 'Prof. Helena Marsh', job_title: 'First Vice President, RNS University', email: 'chief@rns.edu' },
  { role: 'editor', name: 'Prof. Daniel Osei', job_title: 'Vice President for Natural Sciences', email: 'vicescience@rns.edu' },
  { role: 'editor', name: 'Prof. Mira Takahashi', job_title: 'Vice President for Social Sciences', email: 'vicesocial@rns.edu' },
  { role: 'editor', name: 'Dr. Lucas Ferreira', job_title: 'Managing Editor, RNS University Press', email: 'editor@rns.edu' },
];

export const announcements = [
  ['2026-11-10', 'Call for papers: Volume 4 (2027)', 'Submissions for Volume 4 are now open in all journals. The deadline for the first issue is 31 March 2027. See the Author Guidelines for formatting and submission instructions.'],
  ['2026-09-10', 'Volume 3, Issue 2 is now online', 'The second issue of Volume 3 has been published in all ten journals. All articles are open access and can be downloaded as PDF.'],
  ['2026-07-01', 'New journal website launched', 'The journals of RNS University now share one website with full-text search, article statistics and PDF downloads.'],
  ['2026-05-20', 'Reviewer recognition 2026', 'We thank the 248 reviewers who contributed to the journals over the past year. Their names are listed on the Editorial Board page.'],
  ['2026-03-15', 'Volume 3, Issue 1 published', 'The first issue of Volume 3 is available. It includes 30 research articles across the social and natural sciences.'],
  ['2025-12-01', 'Updated author guidelines', 'The reference style and abstract length requirements have been updated. Please review the guidelines before submitting.'],
];

export const pages = {
  about: ['About the Journals', `The Journal of RNS University is published by RNS University Press in ten subject series covering the social and natural sciences.

All journals are peer-reviewed and open access. Each series publishes original research articles, reviews and short communications in English.

Every article is reviewed by at least two independent experts. Issues are published annually, with additional issues when the number of accepted papers requires it.`],
  guidelines: ['Author Guidelines', `Manuscripts should be submitted in English by email to submission@rns.edu.

Length: research articles up to 8,000 words, short communications up to 3,000 words.
Abstract: 150 to 250 words, followed by 4 to 6 keywords.
Format: A4 page, single column, numbered pages. Figures and tables must be numbered and cited in the text.
References: author-year style, listed alphabetically at the end of the paper.

Submissions are checked for originality before peer review. Authors are notified of the decision within 12 weeks.`],
  'editorial-board': ['Editorial Board', `Editor in Chief
Prof. Helena Marsh, First Vice President, RNS University

Editors
Prof. Daniel Osei, Vice President for Natural Sciences
Prof. Mira Takahashi, Vice President for Social Sciences
Dr. Lucas Ferreira, Managing Editor, RNS University Press

Each journal series also has its own section editors and an international advisory board.`],
  contact: ['Contact', `RNS University Press
Street, District, City

General enquiries: journalmanager@rns.edu
Submissions: submission@rns.edu`],
};

export const settings = {
  site_title: 'Journal of RNS University',
  site_description: 'Social Science • Economics • Law • History • Linguistics • Mathematics • Physics • Chemistry • Life Science • Geoenvironmental Science • Information Science',
  reviewers_count: '248',
  cover_caption: '10 Journals in English\nPublished Annually',
  publisher_name: 'RNS University Press',
  publisher_address: 'Street, District, City',
  publisher_email: 'journalmanager@rns.edu',
  submission_email: 'submission@rns.edu',
  copyright_text: '© 2026 RNS University Press. This program is protected by copyright law.',
};
