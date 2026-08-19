[default]
default:
  @just --list --justfile {{justfile()}}

install:
  pnpm install --frozen-lockfile

typecheck:
  pnpm exec tsc --noEmit

build: install clean
  pnpm exec tsc

clean:
  rm -rf dist

publish: build
  pnpm publish
