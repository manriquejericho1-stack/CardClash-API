// Reads the name of the database constraint that an insert, update or delete broke.
// Returns null when the error is not a constraint violation.
const { UniqueConstraintError, ForeignKeyConstraintError } = require('sequelize');

// PostgreSQL uses 23001 (restrict_violation) for ON DELETE/UPDATE RESTRICT,
// which Sequelize wraps as DatabaseError instead of ForeignKeyConstraintError.
const CONSTRAINT_SQLSTATES = new Set(['23001', '23503', '23505']);

function constraintOf(error) {
  const code = error && error.parent && error.parent.code;
  if (
    error instanceof UniqueConstraintError ||
    error instanceof ForeignKeyConstraintError ||
    CONSTRAINT_SQLSTATES.has(code)
  ) {
    return (error.parent && error.parent.constraint) || error.index || 'unknown';
  }
  return null;
}

module.exports = { constraintOf };
