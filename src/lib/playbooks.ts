import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

export type PlaybookActionType = "webhook" | "shell";

export interface PlaybookAction {
  id: string;
  type: PlaybookActionType;
  target: string;
  payload?: any;
}

export async function executePlaybookAction(
  action: PlaybookAction,
): Promise<{ success: boolean; output: string }> {
  try {
    if (action.type === "shell") {
      const { stdout, stderr } = await execAsync(action.target);
      return { success: true, output: stdout || stderr };
    } else if (action.type === "webhook") {
      const res = await fetch(action.target, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(action.payload || {}),
      });
      const text = await res.text();
      return { success: res.ok, output: text };
    }
    return { success: false, output: "Unknown action type" };
  } catch (err: any) {
    return { success: false, output: err.message || String(err) };
  }
}
