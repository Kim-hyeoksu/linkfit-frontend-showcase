import { atom } from "jotai";
import { User } from "./types";

export const userState = atom<User | null>(null);
