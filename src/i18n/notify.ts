// SPDX-License-Identifier: BSD-3-Clause
import { notify as show } from "../ui";
import { translate } from "./translate";

/** ui.tsx's notify, in Steam's language. */
export const notify = (title: string, body: string) => show(translate(title), translate(body));
