# VCSS — Vinmec Clinical Shift Scheduler

**Hoàng Quốc Dũng · VinUni × Vinmec · Nov 2026–Present**

A clinical shift scheduling prototype that helps department schedulers import Excel rosters, generate schedules with OR-Tools CP-SAT, edit assignments, review rule violations, and export schedules using department templates.

Developed during the VinUni × Vinmec program. This repository presents my contributions to requirements analysis, constraint modeling, solver selection, UI/UX design, and frontend development. `SC-04` is the original project identifier and remains in existing paths, configuration, and technical records.

All included sample rosters use synthetic data. The project is a prototype; deployment and time savings in routine hospital use have not been established.

## My contributions

- Identified user needs and scheduling requirements through interviews with doctors and nurses.
- Converted rules on staffing, shift leaders, rest after night shifts, and working hours into scheduling constraints; defined goals for fair shift distribution.
- Reviewed research papers and selected **OR-Tools CP-SAT** to support scheduling based on these constraints.
- Designed the UI/UX and developed the frontend for Excel import, schedule generation and editing, validation results and violation alerts, and export using department templates.

The complete scheduling workflow runs in the Python/Streamlit application. The React frontend and HTML prototypes explore alternative interfaces; the React demo currently uses in-memory synthetic data and has not been connected to the Python backend.

## What the prototype does

| Area | Implemented behavior |
| --- | --- |
| Excel workflow | Read roster templates, preserve fixed assignments, and export schedules with validation and statistics sheets. |
| Scheduling | Apply mandatory constraints and weighted fairness objectives with OR-Tools CP-SAT. Explain detected input conflicts or infeasibility. |
| Editing | Edit an Excel-style grid, retain pinned or deliberately empty cells, and review independent validation results. |
| Department workflow | Manage draft and finalized periods, leave requests, shift swaps, staffing changes, and overtime/compensatory leave records. |
| Access and storage | Role-based screens for schedulers, staff, and administrators; local SQLite storage and backup/restore. |
| Interface exploration | Standalone React/TypeScript demo and HTML prototypes for comparing scheduling workflows. |

The primary researched ruleset covers inpatient nursing in obstetrics. Other department and professional-role rulesets labeled `gia_lap` or `mau` are illustrative.

## How scheduling works

```text
Excel roster + department rules + fixed assignments
                        ↓
              OR-Tools CP-SAT solver
                        ↓
          Independent rule validation
                        ↓
          Review → edit → validate again
                        ↓
             Approve and export Excel
```

The solver searches for assignments that satisfy enabled mandatory rules while minimizing penalties for uneven workloads and other configured preferences. A separate validator checks schedules independently of solver code. The person responsible for scheduling reviews the result before finalizing it.

**Stack:** Python, OR-Tools CP-SAT, Streamlit, SQLite, openpyxl; React, TypeScript, and Vite for the standalone frontend demo.

## Run locally

Requires Python 3.11+. Run commands from the repository root.

On Windows, double-click `app\setup.bat` once, then `app\run.bat`. For a manual setup:

```powershell
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
.\.venv\Scripts\python -m streamlit run app/streamlit_app.py
```

On Linux:

```bash
./demo_for_linux/setup.sh
./demo_for_linux/run_app.sh
```

Open `http://127.0.0.1:8501`. The first launch initializes synthetic demo data and can take about 20–30 seconds. Demo accounts include `tk.demo` (scheduler), `nv3.demo` (staff), and `admin.demo` (administrator), with password `demo`.

Select a department and roster, open a draft period, choose **Xếp lịch giúp tôi**, review the checks, and download the Excel result. Full instructions: [Demo guide](docs/06_huong_dan_chay_demo.md).

### Command-line workflow

Use the Python executable in your virtual environment:

```bash
python -m cli.xep_lich data/synthetic/vao_binh_thuong.xlsx -o data/local/normal_result.xlsx
python -m cli.xep_lich data/synthetic/vao_thieu_nguoi.xlsx -o data/local/understaffed_result.xlsx
python -m cli.xep_lich data/synthetic/vao_lich_tu_xep.xlsx --kiem-tra -o data/local/validation_result.xlsx
```

Create `data/local/` first if it does not exist. These cases demonstrate schedule generation, infeasibility diagnosis, and checking an existing roster.

### React frontend demo

```bash
cd frontend
npm install
npm run dev
```

Open the URL printed by Vite. See [frontend documentation](frontend/README.md) for supported interactions and integration limits. This demo exports CSV; department-template Excel export belongs to the Python application.

## Validation and evidence

The existing report dated **27 Nov 2026** records a normal synthetic scenario solved in **20.4 seconds**, with **11/11 enabled mandatory rule groups passing** and **one warning**. It also records an understaffed scenario and checks on a manually prepared roster. These are recorded prototype results; runtime depends on the input, ruleset, and machine.

The reports contain differing estimates of the time required to prepare a schedule manually. They do not establish an end-to-end time-saving percentage. The proposed five-minute workflow remains an evaluation target.

To run automated tests in your configured Python environment:

```bash
python -m pip install -r requirements-dev.txt
python -m pytest -q
```

On Windows, add `--basetemp .pytest_tmp` if the default temporary directory causes a permission error. Browser test setup is documented in [the Linux demo guide](demo_for_linux/README.md).

## Documentation

| Document | Purpose |
| --- | --- |
| [Portfolio overview](docs/01_project_portfolio.md) | Personal contribution, design decisions, and CV wording. |
| [Clinical constraints](docs/02_clinical_constraints.md) | Rule definitions, source status, assumptions, and code references. |
| [Demo guide](docs/06_huong_dan_chay_demo.md) | Setup, walkthroughs, and manual checks. |
| [Requirements specification](<docs/PRD/01-Đặc tả yêu cầu (SRS).md>) | Functional requirements and acceptance criteria. |
| [Software design](<docs/PRD/02-Thiết kế phần mềm (SDD).md>) | Architecture, solver, validation, storage, and interfaces. |
| [Development records](report/README.md) | Discovery notes, prototype milestones, and evidence limits. |
| [Before pushing](PRE_PUSH_CHECKLIST.md) | Review the files and destination selected for GitHub. |

## Repository layout

```text
app/              Streamlit application, editable grid, roles, domain services, SQLite
roster_core/      CP-SAT constraints, objectives, optimizer, independent validator
io_excel/         Excel input, template handling, and output
cli/              Schedule generation and validation from the command line
rulesets/         Department rules, synthetic examples, and starter templates
synthetic/        Synthetic input generation
data/synthetic/  Included synthetic Excel examples
frontend/         Standalone React/TypeScript interface demo
html_prototype/   HTML interface prototypes and feature comparison
html_redesign/    Alternative interaction designs and design brief
docs/            Portfolio, rules, specifications, and demo documentation
report/           Discovery and development records
tests/            Automated application, solver, and browser tests
```

## Current limits

- Synthetic-data prototype; department-specific rules still include assumptions awaiting confirmation.
- React demo is independent of the Python application and does not run CP-SAT or server-side validation.
- No hospital SSO, external email/Zalo notifications, or confirmed SAP integration format.
- No measured end-to-end improvement against the manual Excel workflow yet.

**Portfolio:** [Hoàng Quốc Dũng on GitHub](https://github.com/QuocDzungH).
