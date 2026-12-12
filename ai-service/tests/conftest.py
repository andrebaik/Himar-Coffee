import os

import pytest

os.environ.setdefault("AI_SKIP_STARTUP_INDEX", "1")


@pytest.fixture
def anyio_backend():
    return "asyncio"
