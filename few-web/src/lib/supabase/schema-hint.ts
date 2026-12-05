export function friendlyDbError(message: string): string {
  if (message.includes("saved_library_recipes") && message.includes("schema cache")) {
    return "Recipe saves need a database update. In few-web run: npm run db:reset";
  }
  if (message.includes("lookup_user_for_share") && message.includes("schema cache")) {
    return "In-app sharing needs a database update. In few-web run: npm run db:reset";
  }
  if (message.includes("recipe_inbox") && message.includes("schema cache")) {
    return "Recipe notifications need a database update. In few-web run: npm run db:reset";
  }
  return message;
}