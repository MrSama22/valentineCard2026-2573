// Entry referenced by index.html — composition only.
// Order matters: boot finishes any pending sign-in before the app mounts.
import "./lib/boot";
import "./__main";
