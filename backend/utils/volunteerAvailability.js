/**
 * Recalculates a volunteer's availability from their account and open work.
 * Call it inside the transaction that changed the account, an assignment or a medical case.
 * A volunteer without a user account who was set to INACTIVE stays INACTIVE.
 */
async function syncVolunteerAvailability(connection, volunteerId) {
    await connection.query(
        `UPDATE volunteers v
         LEFT JOIN users u ON u.user_id = v.user_id
         SET v.availability = CASE
             WHEN v.user_id IS NOT NULL AND u.status <> 'ACTIVE' THEN 'INACTIVE'
             WHEN v.user_id IS NULL AND v.availability = 'INACTIVE' THEN 'INACTIVE'
             WHEN EXISTS (
                 SELECT 1 FROM assignments a
                 WHERE a.volunteer_id = v.volunteer_id AND a.status = 'ACTIVE'
             ) OR EXISTS (
                 SELECT 1 FROM medical_assignments ma
                 WHERE ma.volunteer_id = v.volunteer_id AND ma.status = 'ASSIGNED'
             ) THEN 'BUSY'
             ELSE 'AVAILABLE'
         END
         WHERE v.volunteer_id = ?`,
        [volunteerId]
    );
}

/** Same, for the volunteer profile linked to a user account. Does nothing if there is no profile. */
async function syncVolunteerByUser(connection, userId) {
    const [rows] = await connection.query("SELECT volunteer_id FROM volunteers WHERE user_id = ?", [userId]);

    for (const { volunteer_id } of rows) {
        await syncVolunteerAvailability(connection, volunteer_id);
    }
}

module.exports = { syncVolunteerAvailability, syncVolunteerByUser };
