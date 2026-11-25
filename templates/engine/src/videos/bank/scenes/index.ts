// The owner registry: every set owner's module, in any order (story.ts sorts the shots by frame).
// The engine ships one example owner; a film replaces it with its own (one owner per set, see OWNERS.md).
import type { Owner } from "../kit";
import { owner as example } from "./example";

export const OWNERS: Owner[] = [example];
