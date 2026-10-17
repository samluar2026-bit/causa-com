export function ownsMediaPath(userId: string, path: string) {
  return path.startsWith(`${userId}/`) && !path.includes("..") && !path.includes("\\");
}