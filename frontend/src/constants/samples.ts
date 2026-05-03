/**
 * Built-in sample code snippets and supported language list.
 *
 * Each sample deliberately contains common bugs so users can immediately see
 * the debugger in action without needing to paste their own code.
 */

/** A single sample: a language label and the code string. */
export interface Sample {
  language: string;
  code: string;
}

/** Built-in buggy samples keyed by a human-readable identifier. */
export const SAMPLES: Record<string, Sample> = {
  python_buggy: {
    language: "python",
    code: `def calculate_average(numbers):
    total = 0
    for num in numbers:
        total += num
    average = total / len(numbers)  # runtime error: ZeroDivisionError if empty
    return average

def find_max(lst):
    max_val = lst[0]  # runtime error: IndexError if empty
    for i in range(len(lst) + 1):  # logical: off-by-one, reads past end
        if lst[i] > max_val:
            max_val = lst[i]
    return max_val

numbers = [10, 20, 30, 40]
print("Average:", calculate_average(numbers))
print("Max:", find_max(numbers))
print("Empty average:", calculate_average([]))  # will crash
`,
  },

  javascript_buggy: {
    language: "javascript",
    code: `function fetchUserData(userId) {
  const response = fetch(\`/api/users/\${userId}\`);
  // logical: forgot await — response is a Promise, not the actual data
  const data = response.json();
  return data.name;  // runtime: TypeError — data is Promise
}

function processItems(items) {
  for (var i = 0; i <= items.length; i++) {  // logical: off-by-one
    console.log(items[i].name);  // runtime: items[length] is undefined
  }
}

const user = fetchUserData(42);
console.log("User:", user);  // logs "[object Promise]"
processItems([{name: "Alice"}, {name: "Bob"}]);
`,
  },

  java_buggy: {
    language: "java",
    code: `public class Calculator {
    public static int divide(int a, int b) {
        return a / b;  // runtime: ArithmeticException when b == 0
    }

    public static String getFirstChar(String s) {
        return String.valueOf(s.charAt(0));  // runtime: NullPointerException / StringIndexOutOfBoundsException
    }

    public static void main(String[] args) {
        System.out.println(divide(10, 0));  // will throw
        String result = getFirstChar(null);  // will throw
        System.out.println(result);
    }
}
`,
  },
};

/** All languages the editor and backend support. */
export const LANGUAGES = [
  "python",
  "javascript",
  "typescript",
  "java",
  "c",
  "cpp",
  "go",
  "rust",
  "ruby",
  "php",
  "swift",
  "kotlin",
  "csharp",
] as const;
