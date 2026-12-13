import { Box, Button, Typography } from '@mui/material';
import { Link } from '@/lib/router-compat';
import { LandingNavbar } from '@/components/landing/LandingNavbar';
import { PUBLIC_PRODUCT_PAGES, type ProductPage } from '@/lib/productPageSeo';

/**
 * Server-rendered text for a product page that needs sign-in. The page itself
 * only exists in the browser after the account check, so without this the
 * first response says nothing about it. Kept out of the visual layout; the
 * signed-out view below shows the same text.
 */
export const ProductPageSummary = ({ page }: { page: ProductPage }) => (
  <article className="sr-only" data-testid="product-page-summary">
    <h1>{page.heading}</h1>
    <p>{page.summary}</p>
    <ul>
      {page.points.map((point) => (
        <li key={point}>{point}</li>
      ))}
    </ul>
    <nav aria-label="More of Shuffle Security">
      <ul>
        {PUBLIC_PRODUCT_PAGES.filter((other) => other.path !== page.path).map((other) => (
          <li key={other.path}>
            <a href={other.path} tabIndex={-1}>
              {other.heading}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  </article>
);

const BUTTON_SX = { height: 36, borderRadius: 2, textTransform: 'none', fontWeight: 600, px: 2.5 } as const;

/**
 * What a signed-out visitor sees on a product page that needs sign-in: what the
 * page is for and how to get in, instead of being sent straight to sign-in.
 */
export const ProductPageIntro = ({ page, signInHref }: { page: ProductPage; signInHref: string }) => (
  <>
    <LandingNavbar />
    <Box
      component="main"
      data-testid="product-page-intro"
      sx={{ minHeight: '100vh', bgcolor: 'hsl(var(--background))', pt: '72px' }}
    >
      <Box sx={{ maxWidth: 760, mx: 'auto', px: 3, py: { xs: 6, md: 10 } }}>
        <Typography
          sx={{ fontSize: '0.8rem', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'hsl(var(--primary))', mb: 1.5 }}
        >
          Shuffle Security
        </Typography>
        <Typography component="h1" sx={{ fontSize: { xs: '2rem', md: '2.5rem' }, fontWeight: 700, lineHeight: 1.15, color: 'hsl(var(--foreground))', mb: 2.5 }}>
          {page.heading}
        </Typography>
        <Typography sx={{ fontSize: '1.05rem', lineHeight: 1.7, color: 'hsl(var(--muted-foreground))', mb: 4 }}>
          {page.summary}
        </Typography>
        <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, mb: 5, borderTop: '1px solid hsl(var(--border))' }}>
          {page.points.map((point) => (
            <Box
              component="li"
              key={point}
              sx={{ py: 1.75, borderBottom: '1px solid hsl(var(--border))', fontSize: '0.95rem', lineHeight: 1.6, color: 'hsl(var(--foreground))' }}
            >
              {point}
            </Box>
          ))}
        </Box>
        <Typography sx={{ fontSize: '0.9rem', color: 'hsl(var(--muted-foreground))', mb: 2 }}>
          This page is part of your Shuffle Security workspace. Sign in to open it.
        </Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mb: 7 }}>
          <Button
            component={Link}
            to={signInHref}
            variant="contained"
            sx={{ ...BUTTON_SX, bgcolor: 'hsl(var(--primary))', color: 'hsl(var(--primary-foreground))', '&:hover': { bgcolor: 'hsl(var(--primary) / 0.9)' } }}
          >
            Sign in
          </Button>
          <Button
            component={Link}
            to="/register"
            variant="outlined"
            sx={{ ...BUTTON_SX, color: 'hsl(var(--foreground))', borderColor: 'hsl(var(--border))' }}
          >
            Create account
          </Button>
        </Box>
        <Box component="nav" aria-label="More of Shuffle Security">
          <Typography component="h2" sx={{ fontSize: '0.95rem', fontWeight: 600, color: 'hsl(var(--foreground))', mb: 1.5 }}>
            More of Shuffle Security
          </Typography>
          <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, display: 'flex', flexWrap: 'wrap', columnGap: 3, rowGap: 1 }}>
            {PUBLIC_PRODUCT_PAGES.filter((other) => other.path !== page.path).map((other) => (
              <Box component="li" key={other.path}>
                <Box
                  component="a"
                  href={other.path}
                  sx={{ fontSize: '0.9rem', color: 'hsl(var(--muted-foreground))', textDecoration: 'none', '&:hover': { color: 'hsl(var(--primary))' } }}
                >
                  {other.heading}
                </Box>
              </Box>
            ))}
          </Box>
        </Box>
      </Box>
    </Box>
  </>
);
