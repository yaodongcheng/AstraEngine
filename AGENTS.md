# Astra contributor contract

For any model or human, start with README.md. No specific agent, memory service or provider is required.

- Run `npm run search` to inspect public exports. Check examples and tests before adding an API. Prefer configuring existing modules.
- Keep src independent of games, file paths and external dependencies. Change a public contract with a regression test and a version decision. Game projects lock a packed release.
- Put probes in a unique OS temporary directory. Clean only your own outputs. Never reset user changes, overwrite a released package or replace a baseline to silence a failure.
- Run `npm run check` before handoff. Check visible changes in a browser separately. Report what passed, what was not exercised and any new dependencies.
- For visual delivery see tools/qc/README.md. Only a complete independent run on the actual candidate counts. Never edit a contract, pin, referee, or evidence to make a candidate pass. Keep game data and QC reports outside this repository.
- Read only relevant files. Keep permanent behavior in code and tests. Retire model-specific advice when controlled tests no longer justify it.
