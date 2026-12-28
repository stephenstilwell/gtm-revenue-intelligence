-- One row per opportunity expected to close or closed this quarter.
CREATE TABLE opportunity (
    id TEXT PRIMARY KEY NOT NULL,
    account TEXT NOT NULL,
    owner TEXT NOT NULL,
    segment TEXT NOT NULL,
    stage TEXT NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('open','won','lost')),
    amount INTEGER NOT NULL CHECK(typeof(amount)='integer' AND amount>=0),
    probability REAL NOT NULL CHECK(probability BETWEEN 0 AND 1),
    closeDate TEXT NOT NULL,
    createdDate TEXT NOT NULL CHECK(createdDate <= closeDate),
    idleDays INTEGER NOT NULL CHECK(typeof(idleDays)='integer' AND idleDays>=0),
    nextStep TEXT,
    channel TEXT NOT NULL
);

-- Give each deal one primary intervention so exposure totals are additive.
CREATE VIEW deals AS
SELECT o.*, CAST(ROUND(amount * probability) AS INTEGER) AS expected,
       CASE
         WHEN status <> 'open' THEN NULL
         WHEN idleDays >= 21 THEN 'Stalled'
         WHEN NULLIF(TRIM(nextStep),'') IS NULL THEN 'Missing next step'
         WHEN julianday(closeDate) - julianday(as_of) <= 10
           AND stage IN ('Discovery','Evaluation') THEN 'Close date at risk'
       END AS risk
FROM opportunity AS o CROSS JOIN snapshot;

CREATE VIEW summary AS
SELECT COALESCE(SUM(CASE WHEN status='won' THEN amount END),0) AS won,
       COALESCE(SUM(CASE WHEN status='open' THEN amount END),0) AS pipeline,
       COALESCE(SUM(expected),0) AS forecast,
       AVG(CASE WHEN status<>'open' THEN status='won' END) AS winRate
FROM deals;

CREATE TABLE campaign (
    channel TEXT PRIMARY KEY,
    spend INTEGER NOT NULL CHECK(spend>0),
    leads INTEGER NOT NULL,
    qualified INTEGER NOT NULL CHECK(qualified<=leads)
);

-- Aggregate before joining to prevent repeating campaign costs per deal.
CREATE VIEW efficiency AS
WITH rollup AS (
    SELECT channel, COUNT(*) AS opportunities,
           SUM(status='won') AS customers,
           SUM(CASE WHEN status='won' THEN amount ELSE 0 END) AS won,
           SUM(CASE WHEN status='open' THEN amount ELSE 0 END) AS pipeline
    FROM deals GROUP BY channel
)
SELECT c.*, r.opportunities, r.customers, r.won, r.pipeline,
       1.0*spend/NULLIF(customers,0) AS cac, 1.0*(won-spend)/spend AS roi
FROM campaign AS c JOIN rollup AS r USING(channel)
ORDER BY won DESC, channel;

CREATE TABLE workspace (
    account TEXT PRIMARY KEY,
    owner TEXT NOT NULL,
    plan TEXT NOT NULL,
    seats INTEGER NOT NULL CHECK(seats>0),
    activeUsers INTEGER NOT NULL CHECK(activeUsers BETWEEN 0 AND seats),
    previousUsers INTEGER NOT NULL CHECK(previousUsers>0),
    alerts INTEGER NOT NULL CHECK(alerts>=0)
);

CREATE VIEW adoption AS
SELECT account, owner, plan, seats, activeUsers, previousUsers, alerts,
       1.0*(activeUsers-previousUsers)/previousUsers AS growth,
       CASE WHEN activeUsers*10 >= seats*9 THEN 'Seat limit'
            WHEN activeUsers*2 >= previousUsers*3 THEN 'Usage spike'
            WHEN alerts >= 50 THEN 'Security demand'
            ELSE 'Monitor' END AS signal,
       activeUsers * CASE WHEN plan='Free' THEN 240 ELSE 120 END AS potential
FROM workspace ORDER BY potential DESC, account;
