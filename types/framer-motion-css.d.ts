/**
 * @types/react 19 / csstype allow CSS `pathLength: "none"`, which breaks
 * framer-motion's MotionStyle (expects number | MotionValue). Narrow it for
 * this host so template packages typecheck when imported as source.
 */
import 'csstype';

declare module 'csstype' {
  interface Properties {
    pathLength?: number;
    pathOffset?: number;
    pathSpacing?: number;
  }
}
