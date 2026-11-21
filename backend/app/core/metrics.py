"""Open-source Prometheus / OpenMetrics metrics registry and collector for Black Ship.

Implements standard Prometheus text exposition format (v0.0.4) natively with zero
heavy external dependencies, providing instant integration with Prometheus and Grafana.
"""

from __future__ import annotations

import threading
import time
from typing import Dict, List, Tuple


class MetricsRegistry:
    """Thread-safe, high-performance in-memory metrics registry."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        # Counters: (name, label_keys_tuple) -> {label_values_tuple: float}
        self._counters: Dict[str, Dict[Tuple[str, ...], float]] = {}
        # Gauges: (name, label_keys_tuple) -> {label_values_tuple: float}
        self._gauges: Dict[str, Dict[Tuple[str, ...], float]] = {}
        # Histograms: (name) -> list of sample observations (duration seconds)
        self._histograms: Dict[str, List[float]] = {}
        # Metadata
        self._help: Dict[str, str] = {}
        self._types: Dict[str, str] = {}

    def register_counter(self, name: str, help_text: str) -> None:
        with self._lock:
            if name not in self._counters:
                self._counters[name] = {}
                self._help[name] = help_text
                self._types[name] = "counter"

    def register_gauge(self, name: str, help_text: str) -> None:
        with self._lock:
            if name not in self._gauges:
                self._gauges[name] = {}
                self._help[name] = help_text
                self._types[name] = "gauge"

    def register_histogram(self, name: str, help_text: str) -> None:
        with self._lock:
            if name not in self._histograms:
                self._histograms[name] = []
                self._help[name] = help_text
                self._types[name] = "histogram"

    def inc_counter(self, name: str, amount: float = 1.0, **labels: str) -> None:
        label_key = tuple(sorted(labels.items()))
        with self._lock:
            if name not in self._counters:
                self.register_counter(name, f"Counter {name}")
            bucket = self._counters[name]
            bucket[label_key] = bucket.get(label_key, 0.0) + amount

    def set_gauge(self, name: str, value: float, **labels: str) -> None:
        label_key = tuple(sorted(labels.items()))
        with self._lock:
            if name not in self._gauges:
                self.register_gauge(name, f"Gauge {name}")
            self._gauges[name][label_key] = value

    def observe_histogram(self, name: str, value: float) -> None:
        with self._lock:
            if name not in self._histograms:
                self.register_histogram(name, f"Histogram {name}")
            samples = self._histograms[name]
            samples.append(value)
            # Bound in-memory sample size to last 5000 to prevent unbounded growth
            if len(samples) > 5000:
                self._histograms[name] = samples[-5000:]

    def generate_prometheus_output(self) -> str:
        """Render all metrics in official Prometheus 0.0.4 text format."""
        lines: List[str] = []
        with self._lock:
            # 1. Output Counters
            for name, entries in self._counters.items():
                lines.append(f"# HELP {name} {self._help.get(name, '')}")
                lines.append(f"# TYPE {name} counter")
                if not entries:
                    lines.append(f"{name} 0.0")
                for label_tuples, val in entries.items():
                    if label_tuples:
                        lbl_str = ",".join(f'{k}="{v}"' for k, v in label_tuples)
                        lines.append(f"{name}{{{lbl_str}}} {val}")
                    else:
                        lines.append(f"{name} {val}")

            # 2. Output Gauges
            for name, entries in self._gauges.items():
                lines.append(f"# HELP {name} {self._help.get(name, '')}")
                lines.append(f"# TYPE {name} gauge")
                if not entries:
                    lines.append(f"{name} 0.0")
                for label_tuples, val in entries.items():
                    if label_tuples:
                        lbl_str = ",".join(f'{k}="{v}"' for k, v in label_tuples)
                        lines.append(f"{name}{{{lbl_str}}} {val}")
                    else:
                        lines.append(f"{name} {val}")

            # 3. Output Histograms
            for name, samples in self._histograms.items():
                lines.append(f"# HELP {name} {self._help.get(name, '')}")
                lines.append(f"# TYPE {name} histogram")
                count = len(samples)
                total_sum = sum(samples)
                buckets = [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1.0, 2.5, 5.0, 10.0]
                for b in buckets:
                    b_count = sum(1 for s in samples if s <= b)
                    lines.append(f'{name}_bucket{{le="{b}"}} {b_count}')
                lines.append(f'{name}_bucket{{le="+Inf"}} {count}')
                lines.append(f"{name}_sum {round(total_sum, 6)}")
                lines.append(f"{name}_count {count}")

        lines.append("")  # trailing newline required by prometheus
        return "\n".join(lines)


# Global metrics registry singleton
metrics = MetricsRegistry()

# Standard Pre-registered Platform Metrics
metrics.register_counter("blackship_http_requests_total", "Total number of HTTP requests handled.")
metrics.register_counter("blackship_matching_computations_total", "Total geospatial route matching runs.")
metrics.register_counter("blackship_matches_found_total", "Total successful ride matches generated.")
metrics.register_counter("blackship_co2_saved_kg_total", "Estimated total CO2 emission savings (kg).")
metrics.register_gauge("blackship_active_websocket_connections", "Number of currently active WebSocket connections.")
metrics.register_gauge("blackship_active_journeys_count", "Number of published active journeys in the database.")
metrics.register_histogram("blackship_http_request_duration_seconds", "HTTP request processing latency in seconds.")
metrics.register_histogram("blackship_matching_duration_seconds", "Geospatial matching engine computation duration in seconds.")
