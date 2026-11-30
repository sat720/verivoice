/**
 * Matches unassigned applications to field executives based on area name first,
 * falling back to pincode territory matching.
 */
export function autoAssignUnassigned(applications, executives) {
  const assignedIds = [];
  const now = new Date().toISOString();

  const nextApplications = applications.map((app) => {
    const isUnassigned =
      !app.assignedExecutiveId || app.assignedExecutiveName === 'Unassigned';
    if (!isUnassigned) return app;

    const appArea = (app.area || '').trim().toLowerCase();
    const appPincode = (app.pincode || '').trim();

    let match = executives.find((exec) =>
      exec.areas.some((a) => a.trim().toLowerCase() === appArea)
    );

    if (!match && appArea) {
      match = executives.find((exec) =>
        exec.areas.some(
          (a) =>
            appArea.includes(a.trim().toLowerCase()) ||
            a.trim().toLowerCase().includes(appArea)
        )
      );
    }

    if (!match && appPincode) {
      match = executives.find((exec) => exec.pincodes.includes(appPincode));
    }

    if (!match) return app;

    assignedIds.push(app.id);
    return {
      ...app,
      assignedExecutiveId: match.id,
      assignedExecutiveName: match.name,
      updatedAt: now,
    };
  });

  return {
    assignedCount: assignedIds.length,
    assignedIds,
    applications: nextApplications,
  };
}
