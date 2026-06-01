# BAB I - Introduction

## 1.1 Background

Enterprise traceability is a common requirement in supply-chain systems because organizations need a reliable way to track origin, custody, and movement of goods. In a flower bouquet supply chain, bouquets may pass through flower farms, collection points, logistics operators, florists, and final delivery points. Each transition must be recorded in a trustworthy way so that provenance can be verified later.

Conventional centralized databases can store such data, but they do not naturally provide immutable multi-party auditability. For that reason, this project uses Hyperledger Fabric as a permissioned blockchain platform to model bouquet traceability across organizations that do not fully trust each other.

## 1.2 Problem Statement

The main problem addressed in this project is how to record bouquet lifecycle events in a way that is:

- immutable,
- auditable,
- verifiable across organizations,
- and easy to query by stakeholders.

## 1.3 Project Objectives

This project aims to:

- build a permissioned enterprise blockchain traceability system,
- track flower bouquets from origin to delivery,
- store the current state in CouchDB,
- preserve the complete transaction history in Fabric ledger history,
- provide a REST API for application access,
- and provide a browser-based simulation UI for testing.

## 1.4 Scope

The system focuses on a bouquet traceability workflow with the following lifecycle:

- Harvested,
- Assembled,
- In-Transit,
- Delivered.

The implementation remains within the Fabric samples ecosystem using `test-network` and `asset-transfer-basic`.

## 1.5 Report Structure

The report is organized into five chapters:

- BAB I: Introduction,
- BAB II: Literature Review and System Design,
- BAB III: Implementation,
- BAB IV: Testing and Results,
- BAB V: Conclusion and Suggestions.
