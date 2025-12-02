-- Add specific Bukidnon emergency teams requested by user

-- Maramag MDRRM (Municipal Disaster Risk Reduction and Management)
INSERT INTO emergency_teams (name, type, latitude, longitude, hotline, address) VALUES
('Maramag MDRRM', 'rescue', 7.9048, 125.0892, '+63-88-221-9012', 'Maramag Municipal Hall, Maramag, Bukidnon'),

-- Valencia CDRRM (City Disaster Risk Reduction and Management)
('Valencia CDRRM', 'rescue', 7.9064, 125.0942, '+63-88-828-5678', 'Valencia City Hall, Valencia City, Bukidnon'),

-- Pangantucan MDRRMC (Municipal Disaster Risk Reduction and Management Council)
('Pangantucan MDRRMC', 'rescue', 7.8342, 124.8358, '+63-88-221-7890', 'Pangantucan Municipal Hall, Pangantucan, Bukidnon'),

-- Adutyon Rescue Team
('Adutyon Rescue Team', 'rescue', 7.8197, 124.8292, '+63-88-221-1111', 'Adutyon Barangay Hall, Pangantucan, Bukidnon');

-- Verify the teams were added
SELECT name, type, latitude, longitude, hotline, address FROM emergency_teams WHERE name IN (
    'Maramag MDRRM',
    'Valencia CDRRM',
    'Pangantucan MDRRMC',
    'Adutyon Rescue Team'
);
