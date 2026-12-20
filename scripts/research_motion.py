"""Render the silent research films. Pass a study name to rebuild only that film."""
from argparse import ArgumentParser

from research_art import SCENES, render_scene

if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('plate', nargs='?', choices=SCENES)
    args = parser.parse_args()
    for name in [args.plate] if args.plate else SCENES:
        render_scene(name, 'clip')
