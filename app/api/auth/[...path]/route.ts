import { neonAuth } from "@/utils/auth/neonServer";

export const { GET, POST, PUT, DELETE, PATCH } = neonAuth.handler();
