// Built-in question banks (used when no API key is configured)

const BUILTIN_QUIZ = [
  {
    topic: "goroutines", difficulty: "beginner",
    question: "What keyword launches a goroutine?",
    options: ["async", "go", "spawn", "thread"],
    answer: 1,
    explanation: "The `go` keyword is used to launch a goroutine. You write `go myFunc()` to run `myFunc` concurrently. Unlike some languages, Go doesn't have `async/await` or `spawn` — it uses `go` for all concurrency."
  },
  {
    topic: "channels", difficulty: "beginner",
    question: "How do you create a buffered channel with capacity 5?",
    code: `ch := ___("int", 5)`,
    options: ["make(chan int, 5)", "chan(int, 5)", "new(chan int, 5)", "channel(int, 5)"],
    answer: 0,
    explanation: "Buffered channels are created with `make(chan T, capacity)`. A buffered channel won't block on send until it's full. Unbuffered channels (no second arg) block on every send until a receiver is ready."
  },
  {
    topic: "interfaces", difficulty: "intermediate",
    question: "Which of the following correctly implements a Go interface?",
    code: `type Stringer interface {\n    String() string\n}`,
    options: [
      "type Dog struct{} implements Stringer { ... }",
      "type Dog struct{}\\nfunc (d Dog) String() string { return \"dog\" }",
      "type Dog struct{} : Stringer { String() string }",
      "var Dog Stringer = struct{ String() string }{}"
    ],
    answer: 1,
    explanation: "Go uses implicit interface satisfaction — you never write `implements`. If a type has all the methods an interface requires, it satisfies that interface automatically. Just define the method with the right signature."
  },
  {
    topic: "errors", difficulty: "beginner",
    question: "What is the idiomatic way to handle errors in Go?",
    options: [
      "try { } catch(e) { }",
      "if err != nil { return err }",
      "throw new Error(msg)",
      "error.handle(fn)"
    ],
    answer: 1,
    explanation: "Go doesn't have exceptions. Functions return errors as the last return value. The idiomatic pattern is to check `if err != nil` immediately after each call that can fail, and either handle or propagate the error."
  },
  {
    topic: "maps", difficulty: "beginner",
    question: "How do you safely check if a key exists in a map?",
    code: `m := map[string]int{"a": 1}\nval, ___ := m["b"]`,
    options: [
      'val, exists := m["b"]',
      'val, ok := m["b"]',
      'val := m.get("b")',
      'if m.has("b") { val = m["b"] }'
    ],
    answer: 1,
    explanation: "The two-value form `val, ok := m[key]` is the safe way to check map existence. `ok` is a bool — true if the key exists, false if not. Using just `val := m[key]` gives the zero value for missing keys, which can hide bugs."
  },
  {
    topic: "structs", difficulty: "intermediate",
    question: "What does embedding a struct in another struct provide?",
    code: `type Animal struct { Name string }\ntype Dog struct {\n    Animal\n    Breed string\n}`,
    options: [
      "Inheritance — Dog inherits Animal's methods and fields via IS-A relationship",
      "Composition — Dog promotes Animal's fields/methods, enabling reuse",
      "Polymorphism — Dog instances can be assigned to Animal variables",
      "Encapsulation — Animal fields are private to Dog"
    ],
    answer: 1,
    explanation: "Go uses composition over inheritance. Embedding `Animal` in `Dog` promotes Animal's fields and methods, so you can access `dog.Name` directly. It's NOT classical inheritance — Go has no IS-A relationship. You can still access the embedded type explicitly as `dog.Animal`."
  },
  {
    topic: "goroutines", difficulty: "intermediate",
    question: "What happens if the main goroutine exits before other goroutines finish?",
    options: [
      "Go waits for all goroutines to complete before exiting",
      "The runtime panics with a goroutine leak error",
      "All goroutines are killed — the program exits immediately",
      "Goroutines continue running as background daemons"
    ],
    answer: 2,
    explanation: "When `main()` returns, the entire program exits — all goroutines are killed immediately. You need `sync.WaitGroup` or a blocking channel to wait for goroutines. This is a common bug for newcomers who expect goroutines to finish on their own."
  },
  {
    topic: "channels", difficulty: "advanced",
    question: "Which code correctly uses `select` to receive from the first available channel?",
    code: `ch1 := make(chan int)\nch2 := make(chan string)`,
    options: [
      "switch { case v := <-ch1: ... case v := <-ch2: ... }",
      "select { case v := <-ch1: ... case v := <-ch2: ... }",
      "receive(ch1, ch2) { case v: ... }",
      "for ch1 | ch2 { ... }"
    ],
    answer: 1,
    explanation: "`select` is Go's multiplexer for channels. It blocks until one of the cases can proceed, then executes that case. If multiple are ready, it picks one at random. Add a `default:` case to make it non-blocking."
  }
];

const BUILTIN_DEBUG = [
  {
    topic: "goroutines", difficulty: "beginner",
    description: "This program tries to print from a goroutine, but nothing prints. Why?",
    buggyCode: `package main

import "fmt"

func main() {
    go func() {
        fmt.Println("Hello from goroutine!")
    }()
}`,
    fixedCode: `package main

import (
    "fmt"
    "time"
)

func main() {
    go func() {
        fmt.Println("Hello from goroutine!")
    }()
    time.Sleep(100 * time.Millisecond) // or use sync.WaitGroup
}`,
    explanation: "The main goroutine exits before the spawned goroutine has a chance to run, killing the whole program. Fix: use `time.Sleep` (quick hack), `sync.WaitGroup` (idiomatic), or a channel to wait for completion."
  },
  {
    topic: "loops", difficulty: "beginner",
    description: "This loop should print 0 through 4, but all goroutines print the same value. What's wrong?",
    buggyCode: `package main

import (
    "fmt"
    "sync"
)

func main() {
    var wg sync.WaitGroup
    for i := 0; i < 5; i++ {
        wg.Add(1)
        go func() {
            defer wg.Done()
            fmt.Println(i)
        }()
    }
    wg.Wait()
}`,
    fixedCode: `package main

import (
    "fmt"
    "sync"
)

func main() {
    var wg sync.WaitGroup
    for i := 0; i < 5; i++ {
        wg.Add(1)
        i := i // shadow the loop variable
        go func() {
            defer wg.Done()
            fmt.Println(i)
        }()
    }
    wg.Wait()
}`,
    explanation: "Classic closure-over-loop-variable bug. All goroutines capture the same `i` variable, which is 5 by the time they run. Fix: shadow the variable with `i := i` inside the loop, creating a new variable per iteration."
  },
  {
    topic: "pointers", difficulty: "intermediate",
    description: "This function should modify the struct, but the caller doesn't see the change. Why?",
    buggyCode: `package main

import "fmt"

type Counter struct {
    count int
}

func increment(c Counter) {
    c.count++
}

func main() {
    c := Counter{}
    increment(c)
    fmt.Println(c.count) // prints 0, not 1
}`,
    fixedCode: `package main

import "fmt"

type Counter struct {
    count int
}

func increment(c *Counter) {
    c.count++
}

func main() {
    c := Counter{}
    increment(&c)
    fmt.Println(c.count) // now prints 1
}`,
    explanation: "Go passes arguments by value. `increment(c Counter)` receives a copy of the struct — modifying it doesn't affect the original. Fix: use a pointer receiver `*Counter` and pass `&c`. This is fundamental to Go's value semantics."
  },
  {
    topic: "types", difficulty: "intermediate",
    description: "This code doesn't compile. Can you find and fix the type error?",
    buggyCode: `package main

import "fmt"

func add(a, b int) int {
    return a + b
}

func main() {
    x := 5
    y := 3.14
    result := add(x, y)
    fmt.Println(result)
}`,
    fixedCode: `package main

import "fmt"

func add(a int, b int) int {
    return a + b
}

func main() {
    x := 5
    y := 3.14
    result := add(x, int(y)) // explicit conversion
    fmt.Println(result)       // prints 8
}`,
    explanation: "Go has no implicit type conversions. `y` is inferred as `float64`, which can't be passed where `int` is expected. You must explicitly convert: `int(y)`. Note this truncates (3.14 → 3). If you need float math, change `add` to take `float64` instead."
  },
  {
    topic: "concurrency", difficulty: "advanced",
    description: "This code has a data race. Find it and fix it using a mutex.",
    buggyCode: `package main

import (
    "fmt"
    "sync"
)

var counter int

func increment(wg *sync.WaitGroup) {
    defer wg.Done()
    counter++ // RACE CONDITION
}

func main() {
    var wg sync.WaitGroup
    for i := 0; i < 1000; i++ {
        wg.Add(1)
        go increment(&wg)
    }
    wg.Wait()
    fmt.Println(counter)
}`,
    fixedCode: `package main

import (
    "fmt"
    "sync"
)

var (
    counter int
    mu      sync.Mutex
)

func increment(wg *sync.WaitGroup) {
    defer wg.Done()
    mu.Lock()
    counter++
    mu.Unlock()
}

func main() {
    var wg sync.WaitGroup
    for i := 0; i < 1000; i++ {
        wg.Add(1)
        go increment(&wg)
    }
    wg.Wait()
    fmt.Println(counter) // always 1000
}`,
    explanation: "Multiple goroutines reading and writing `counter` simultaneously is a data race — undefined behavior. Fix: protect the shared variable with `sync.Mutex`. Alternative: use `sync/atomic.AddInt64` for simple counters, or restructure with channels to avoid shared state entirely."
  }
];

const BUILTIN_SYNTAX = [
  {
    topic: "declarations", difficulty: "beginner",
    description: "Declare an integer variable using short variable declaration",
    template: "___ := 42",
    blanks: [{ placeholder: "x", answer: "x", hint: "any valid variable name" }],
    fullCode: "x := 42",
    explanation: "`:=` is the short variable declaration operator. It infers the type from the right-hand side. `x := 42` declares `x` as `int`. Only works inside functions — package-level vars need `var x = 42`."
  },
  {
    topic: "goroutines", difficulty: "beginner",
    description: "Launch a goroutine that calls greet()",
    template: "___ greet()",
    blanks: [{ placeholder: "go", answer: "go", hint: "keyword" }],
    fullCode: "go greet()",
    explanation: "The `go` keyword starts a new goroutine. The goroutine runs concurrently with the calling function. It's lightweight — you can have millions of goroutines."
  },
  {
    topic: "channels", difficulty: "beginner",
    description: "Create an unbuffered channel of strings",
    template: 'ch := ___(chan ___)',
    blanks: [
      { placeholder: "make", answer: "make", hint: "built-in function" },
      { placeholder: "string", answer: "string", hint: "type name" }
    ],
    fullCode: "ch := make(chan string)",
    explanation: "`make` is required to create channels, maps, and slices. `chan string` is the type — a channel that carries strings. Unbuffered channels synchronize sender and receiver."
  },
  {
    topic: "functions", difficulty: "intermediate",
    description: "Define a function that takes two ints and returns their sum",
    template: '___ add(a, b ___) ___ {\n    return a + b\n}',
    blanks: [
      { placeholder: "func", answer: "func", hint: "keyword" },
      { placeholder: "int", answer: "int", hint: "parameter type" },
      { placeholder: "int", answer: "int", hint: "return type" }
    ],
    fullCode: "func add(a, b int) int {\n    return a + b\n}",
    explanation: "Go function syntax: `func name(params) returnType {}`. When multiple params share a type, you can write `a, b int` instead of `a int, b int`. Go supports multiple return values too: `func divide(a, b float64) (float64, error)`."
  },
  {
    topic: "interfaces", difficulty: "intermediate",
    description: "Define an interface called Shape with an Area method",
    template: '___ Shape {\n    ___()\n}',
    blanks: [
      { placeholder: "type ... interface", answer: "type Shape interface", hint: "keyword + name + keyword" },
      { placeholder: "Area() float64", answer: "Area() float64", hint: "method signature" }
    ],
    fullCode: "type Shape interface {\n    Area() float64\n}",
    explanation: "Interfaces in Go are defined with `type Name interface { ... }`. Any type that implements all the methods automatically satisfies the interface — no explicit `implements` declaration needed."
  },
  {
    topic: "channels", difficulty: "advanced",
    description: "Use select to receive from ch1 or ch2, whichever is ready first",
    template: '___ {\n___ v1 := <-ch1:\n    fmt.Println(v1)\n___ v2 := <-ch2:\n    fmt.Println(v2)\n}',
    blanks: [
      { placeholder: "select", answer: "select", hint: "keyword" },
      { placeholder: "case", answer: "case", hint: "keyword" },
      { placeholder: "case", answer: "case", hint: "keyword" }
    ],
    fullCode: "select {\ncase v1 := <-ch1:\n    fmt.Println(v1)\ncase v2 := <-ch2:\n    fmt.Println(v2)\n}",
    explanation: "`select` waits on multiple channel operations. When multiple are ready, it picks one randomly. With a `default:` case it becomes non-blocking. `select {}` blocks forever — useful for keeping the main goroutine alive."
  }
];
