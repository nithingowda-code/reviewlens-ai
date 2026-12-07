import logging
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import CORS_ORIGINS, configure_logging
from app.routers import batch, meta, product, review

logger = configure_logging()

app = FastAPI(
    title="ReviewLens API",
    description="AI Product & Sentiment Intelligence powered by BERT & Transformers",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(
    request: Request, exc: RequestValidationError
) -> JSONResponse:
    errors = exc.errors()
    msg = errors[0].get("msg", "Invalid request input.") if errors else "Invalid input."
    logger.warning("Validation error on %s: %s", request.url.path, msg)
    return JSONResponse(status_code=422, content={"detail": str(msg)})


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    logger.exception("Unhandled error on %s", request.url.path)
    return JSONResponse(
        status_code=500,
        content={"detail": "An unexpected internal error occurred."},
    )


app.include_router(meta.router)
app.include_router(product.router)
app.include_router(review.router)
app.include_router(batch.router)


@app.get("/")
def root() -> dict[str, str]:
    return {"message": "ReviewLens API is running. Visit /docs for OpenAPI documentation."}
