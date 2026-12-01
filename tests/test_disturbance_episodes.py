"""Unit tests for RF disturbance episode extraction (pure logic)."""

import pytest

from engine.disturbance_episodes import extract_episodes


def test_single_episode_with_peak_label():
    out = extract_episodes([(0.0, True, "a"), (1.0, True, "longer label here"), (2.0, False)])
    assert len(out) == 1
    assert out[0]["start"] == 0.0
    assert out[0]["end"] == 1.0
    assert out[0]["duration_s"] == 1.0
    assert out[0]["peak"] == "longer label here"
    assert out[0]["open"] is False


def test_open_episode_at_stream_end():
    out = extract_episodes([(5.0, True)])
    assert len(out) == 1
    assert out[0]["open"] is True
    assert out[0]["duration_s"] == 0.0


def test_multiple_episodes_split_on_gaps():
    out = extract_episodes([(0.0, True), (1.0, False), (2.0, True), (3.0, True), (4.0, False)])
    assert [e["start"] for e in out] == [0.0, 2.0]
    assert out[1]["end"] == 3.0


def test_short_runs_filtered_as_noise():
    out = extract_episodes([(0.0, True), (1.0, False), (2.0, True), (3.0, True), (4.0, False)], min_samples=2)
    assert len(out) == 1
    assert out[0]["start"] == 2.0


def test_garbage_never_raises():
    assert extract_episodes(None) == []
    assert extract_episodes("junk") == []
    assert extract_episodes([None, 42, ("x",), ("y", "notabool", 1, 2, 3)]) == []
    assert extract_episodes([(0.0, True)], min_samples="many")[0]["open"] is True


def test_empty_stream():
    assert extract_episodes([]) == []
