import { execSync } from "node:child_process";

function run(cmd: string) {
  console.log("> " + cmd);
  execSync(cmd, { stdio: "inherit" });
}

run("npx prisma db push");
run("node dist/scripts/seed.js");
