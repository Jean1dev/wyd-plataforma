import "server-only";

import * as grpc from "@grpc/grpc-js";
import { channelOptions, credentials, webApiAddress, webProtoPackage } from "./channel";

// Players-online report from the game server (w2pp-OpenWYD ServerStatusService,
// issue #40). int64 fields arrive as strings (proto-loader longs: String).
export type GetServerStatusResponse = {
  online: number;
  peak_today: number;
  updated_at_unix: string;
};

type Cb<R> = (err: grpc.ServiceError | null, res: R) => void;

type ServerStatusClient = {
  GetServerStatus(req: Record<string, never>, cb: Cb<GetServerStatusResponse>): void;
};

type WebProto = {
  web: {
    v1: {
      ServerStatusService: new (
        address: string,
        credentials: grpc.ChannelCredentials,
        options?: grpc.ClientOptions,
      ) => ServerStatusClient;
    };
  };
};

const proto = webProtoPackage as unknown as WebProto;

let client: ServerStatusClient | undefined;

export function getServerStatus(): Promise<GetServerStatusResponse> {
  if (!client) {
    client = new proto.web.v1.ServerStatusService(webApiAddress(), credentials(), channelOptions());
  }
  const c = client;
  return new Promise((resolve, reject) => {
    c.GetServerStatus({}, (err, res) => (err ? reject(err) : resolve(res)));
  });
}
