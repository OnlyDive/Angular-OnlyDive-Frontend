import {Images} from "./Images";

export interface SpotComment{
  uuid? : string;
  name : string;
  description : string;
  spotUuid? : string;
  username? : string;
  creationDate? : string;
  images?: Images[];
  /** water temperatures the diver read, °C (optional) */
  surfaceTemperature?: number | null;
  depthTemperature?: number | null;
  /** depth in metres of depthTemperature */
  temperatureDepth?: number | null;
  /** the author's profile photo */
  userAvatarUuid?: string | null;
}
