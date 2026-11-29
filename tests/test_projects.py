"""Validate the two standard-library project references with disposable fixtures."""
import importlib.util
from pathlib import Path
import tempfile
import unittest

ROOT = Path(__file__).resolve().parent.parent


def load_project(number):
    spec = importlib.util.spec_from_file_location(f"project_{number}", ROOT / f"assets/projects/project-{number}.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class ProjectReferences(unittest.TestCase):
    def test_sorter_previews_then_moves_without_overwriting(self):
        project = load_project(1)
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            (root / "photo.PNG").write_text("photo", encoding="utf-8")
            (root / "note.txt").write_text("note", encoding="utf-8")
            self.assertEqual(len(project.organize(root)), 2)
            self.assertTrue((root / "photo.PNG").exists())
            project.organize(root, apply=True)
            self.assertEqual((root / "图片/photo.PNG").read_text(encoding="utf-8"), "photo")
            (root / "photo.PNG").write_text("new", encoding="utf-8")
            project.organize(root, apply=True)
            self.assertEqual((root / "图片/photo.PNG").read_text(encoding="utf-8"), "photo")
            self.assertTrue((root / "photo.PNG").exists())

    def test_analyzer_matches_downloadable_fixture_and_empty_input(self):
        project = load_project(2)
        fixture = (ROOT / "assets/projects/scores.csv").read_text(encoding="utf-8-sig")
        means, ranking = project.analyze(fixture)
        self.assertEqual(means, {"math": 85.0, "english": 90.0})
        self.assertEqual([row["name"] for row in ranking], ["小红", "小明"])
        self.assertEqual(project.analyze("name,math\n")[0], {"math": 0})
        with self.assertRaisesRegex(ValueError, "第 2 行"):
            project.analyze("name,math\n明,wrong\n")

    def test_all_downloadable_sources_compile(self):
        for file in (ROOT / "assets/projects").glob("*.py"):
            with self.subTest(file=file.name):
                compile(file.read_text(encoding="utf-8"), str(file), "exec")


if __name__ == "__main__":
    unittest.main()
