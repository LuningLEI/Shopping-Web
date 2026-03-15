import * as React from 'react';
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardMedia from '@mui/material/CardMedia';
import Typography from '@mui/material/Typography';
import { US_CURRENCY } from "../utils/constants";

export default function ProductCard({productName, productPrice, imagePath}) {
  const theme = useTheme();
  
  return (
    <Card sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Box sx={{ display: 'flex', flexDirection: 'column', position: 'relative', paddingBottom: '1rem' }}>
        <CardContent sx={{ flex: '1 0 auto' }}>
          <Typography
            component="div"
            variant="h6"
            sx={{ 
              color: 'text.secondary',
              display: '-webkit-box',
              WebkitBoxOrient: 'vertical',
              WebkitLineClamp: 3,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              width: { xs: '100%', sm: '300px' }, 
              lineHeight: 1.5,                     
              height: '4.5em',
              fontSize: { xs: '1rem', sm: '1.25rem', md:'1.5rem'},
            }}
          >
            {productName}
          </Typography>
          <Typography
            variant="subtitle1"
            component="div"
            sx={{ color: 'text.secondary', fontSize:{ xs: '1rem', sm: '1.25rem', md:'1.5rem'}, fontWeight: 'bold' }}
          >
            {US_CURRENCY.format(productPrice)}
          </Typography>
        </CardContent>

        <CardMedia
          component="img"
          sx={{
            // padding:.1, 
            width: 50,
            alignSelf: 'flex-end', // Aligns image to bottom right
            position: 'absolute',
            bottom: 10, // Adjust vertical position if needed
            right: 10   // Adjust horizontal position if needed
          }}
          image={imagePath}
          alt="image alt"
        />
      </Box>
    </Card>

  );
}