import type * as Contract from './generated/contracts';
import type { DeviceAuthorizationStatus, DeviceRecoveryStatus } from './generated/contracts';
import type { DeviceState } from "./enums";

export default class DeviceStatus implements Contract.DeviceStatus {
    id!: string;
    name!: string;
    state!: DeviceState;
    message: string = "";
    /** Only for a device that signs in to a provider (Core 2.4.0). */
    authorization?: DeviceAuthorizationStatus | null;
    /** The node's retries of a failed device (Node 2.6.0). */
    recovery?: DeviceRecoveryStatus | null;
}
