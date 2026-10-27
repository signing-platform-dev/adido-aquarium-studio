/** Safe, exact-match public error boundary for the disabled-by-default intake.
 * Never reflect database exception text, SQL identifiers, credentials, vendor
 * diagnostics or arbitrary thrown values to prospective customers.
 */
const CUSTOMER_VALIDATION_ERRORS=new Set([
  "Request payload is invalid",
  "Contact fields are incomplete",
  "Explicit data-processing consent is required",
  "Aquarium design is invalid",
  "Design exceeds the request size limit"
]);
export function safePublicIntakeError(error){
  if(error instanceof SyntaxError)return {status:400,message:"Invalid JSON"};
  const message=error instanceof Error?error.message:"";
  if(message==="Request body too large")return {status:413,message:"Request body too large"};
  if(message==="JSON request required")return {status:415,message:"JSON request required"};
  if(CUSTOMER_VALIDATION_ERRORS.has(message))return {status:422,message};
  if(typeof message==="string"&&message.includes("UNIQUE constraint"))
    return {status:409,message:"Please retry"};
  return {status:503,message:"Request service temporarily unavailable"};
}
