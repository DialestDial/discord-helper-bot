const requestsChannelId = "1394114179488551133";

import joinList from "../../../util/joinList";
import { Message } from "discord.js";

export = async (message: Message) => joinList(message, requestsChannelId);
