
from app.runner import run


def test_valid_python():
    assert run("print('hello')")["passed"]


def test_syntax_error():
    assert not run("if:")["passed"]


def test_disallowed_import():
    assert not run("import pathlib")["passed"]


def test_printed_error_is_failure():
    result = run(
        'print("Error: Returned symbol ZROUSD does not match requested BTCUSD")'
    )
    assert not result["passed"]


def test_normal_output_passes():
    result = run('print("BTCUSD mark price: 90000")')
    assert result["passed"]


if __name__ == "__main__":
    tests = [
        test_valid_python,
        test_syntax_error,
        test_disallowed_import,
        test_printed_error_is_failure,
        test_normal_output_passes,
    ]

    for test in tests:
        test()
        print(f"PASSED: {test.__name__}")

    print("\nAll 5 tests passed!")
