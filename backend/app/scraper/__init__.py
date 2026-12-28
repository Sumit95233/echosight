"""Scraper package exports for product reviews and social discussions."""

from .product_scraper import scrape_product_reviews
from .social_scraper import scrape_social_posts

__all__ = ["scrape_product_reviews", "scrape_social_posts"]
