import { refreshSoon } from "../router";
export function revalidatePath() {
  refreshSoon();
}
export function revalidateTag() {
  refreshSoon();
}
