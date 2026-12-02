# DAA Assignment 2 - Handwritten Style

> Note: your file is a **DAA** (Design & Analysis of Algorithms) assignment, not DBMS.
> So the answers are for DAA: sorting, string matching, BFS/DFS, topological sort.

---

## 1. What is this?

A small program that writes your assignment on **ruled A4 pages** so it looks handwritten.
Print it, take a black & white xerox, done.

---

## 2. Folder structure

```
DAA_Assignment_2/
│
├── README.md                      <- this file
│
├── output/                        <- THE FINAL FILES (open these)
│   ├── DAA_Assignment2_ruled_pages.pdf   <- print this one (has notebook lines)
│   ├── DAA_Assignment2_plain_pages.pdf   <- same, but plain white paper
│   ├── pages_png_ruled/                  <- each page as a picture (page_1.png ...)
│   └── pages_png_plain/                  <- same, plain paper
│
├── src/                           <- the program (only touch if you want to change something)
│   ├── generate.py                <- RUN THIS to make the PDFs
│   ├── content.py                 <- what is written on each page (Q1 to Q7)
│   ├── algos.py                   <- solves every question with code (so answers are correct)
│   ├── diagrams.py                <- draws graphs, trees, boxes, arrows
│   ├── handwriting.py             <- makes letters look hand-written
│   └── verify_answers.py          <- prints all answers to double check
│
└── fonts/                         <- font files used for the handwriting
    ├── ComicRelief-Regular.ttf
    └── ComicRelief-Bold.ttf
```

---

## 3. How to use (3 easy steps)

1. Open `output/DAA_Assignment2_ruled_pages.pdf`
2. Print on **A4**, scale **100%** (do not "fit to page")
3. Take a **black & white xerox** and fill your **USN** and **Div** by pen on the blank lines

> Tip: use the **plain** PDF only if you are printing on your own ruled sheets.

---

## 4. What is inside (questions and answers)

| Q.No | Topic | Final Answer |
|------|-------|--------------|
| 1 | Selection & Bubble Sort on 20,45,78,15,14,99 | 14 15 20 45 78 99 (Selection: 3 swaps, Bubble: 7 swaps) |
| 2 | Merge Sort on R,O,H,I,T,I,S,G,O,O,D (with divide/merge diagram) | D G H I I O O O R S T |
| 3 | Quick Sort on 36,51,16,26,81,21,91,46 (pivot = first element) | 16 21 26 36 46 51 81 91 |
| 4 | Topological sort for courses + why cycles fail | Cycle = no vertex with in-degree 0 -> no valid order |
| 5 | Brute-force search "DATA" in "BIGDATAANALYSISDATA" | Found at index 3 and 15, total comparisons = **22** |
| 6 | BFS & DFS from vertex a (2 graphs) | Graph 1: BFS `a b e c f d g h`, DFS `a b c d h g f e`<br>Graph 2: BFS `a b e c f d g`, DFS `a b c d g f e` |
| 7 | Kahn's algorithm on the DAG | A B D C E F G |

---

## 5. How to re-make the PDF (only if you change something)

```bash
cd src
python3 verify_answers.py    # check the answers
python3 generate.py          # creates new PDFs in ../output/
```

Needs: `python3`, and these packages: `numpy`, `opencv-python`, `pillow`, `img2pdf`.

---

## 6. Things to remember

- Graph traversal uses **alphabetical order** for neighbours. If your teacher uses a different rule, the order can change.
- Quick Sort uses the **first element as pivot**.
- Please **read the answers once** - your teacher may ask you in class.
- The handwriting is computer-made, so check every page after printing (diagrams, tables, nothing cut off).
