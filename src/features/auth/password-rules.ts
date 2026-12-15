/**
 * The signup schema and the checklist on the form use these rules. Supabase
 * also applies them. Refer to minimum_password_length and password_requirements
 * in supabase/config.jsonc.
 */
export const PASSWORD_RULES = [
  {
    label: "At least 8 characters",
    error: "Use at least 8 characters",
    isMet: (password: string) => password.length >= 8,
  },
  {
    label: "A letter",
    error: "Include at least one letter (a–z)",
    isMet: (password: string) => /[a-z]/i.test(password),
  },
  {
    label: "A number",
    error: "Include at least one number",
    isMet: (password: string) => /[0-9]/.test(password),
  },
];
