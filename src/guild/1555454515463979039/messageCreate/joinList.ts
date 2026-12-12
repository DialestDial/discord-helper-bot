const requestsChannelId = "1567967169298432144";

import joinList from "../../../util/joinList";
import { Message } from "discord.js";

export = async (message: Message) => joinList(message, requestsChannelId);
