# Contributing a model

A model is a folder under `models/`, named in lower case words joined by hyphens, such as `togaf-content` or `archimate-application-layer`. It holds:

- `model.yaml` (or `model.json`): the metamodel, in Flow's [metamodel file format](https://github.com/flow-ea/Flow/blob/main/docs/metamodel-format.md). Start it with `# yaml-language-server: $schema=../../schema/metamodel.schema.json` so that editors can check it.
- `README.md`: a `# Title` heading, then a one-sentence summary of at most 200 characters, which Flow shows in its list of models. After that, what the model is for, where it comes from, what each diagram type shows, and anything a person should know before importing it.

The simplest way to write one is to build it in Flow and export it from **Settings** > **Metamodel** > **Import and export**. An exported file writes out every setting, so you can remove any that only repeat a default.

## Before opening a pull request

1. Run `npm install`, `npm run index` and `npm run validate`, and commit the updated `index.json`. Continuous integration runs the same check.
2. Import the model into an empty organisation in Flow, and check that it is accepted and that its diagram types draw sensibly.
3. Say in the pull request which version of Flow you tested with.

## Rules

- Only contribute what you have the right to publish under the Apache License 2.0. A model based on a published framework or product should describe it in your own words, and its README should name the source. Do not copy a framework's text or a vendor's documentation.
- Name products and frameworks only to say what a model is compatible with. Do not suggest that their owners made or endorse it.
- Keep a model's names in English, like the rest of Flow's files.
- A change to an existing model should keep working for organisations that already imported it: importing never deletes, so a renamed type arrives as a new type beside the old one.

## The schema

`schema/metamodel.schema.json` is copied from Flow's `docs/metamodel.schema.json`. Do not edit it here. When Flow's format changes, a pull request copies the new file across and updates any model it affects.
