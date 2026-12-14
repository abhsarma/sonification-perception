import { useEffect, useMemo } from 'react';
import { Center, Stack, Text } from '@mantine/core';
import { range } from 'd3-array';
import BarPlot from './barplot';
import { sampleBeta } from './betaDist';
import AudioPlot, { Mapping } from './sonification';
import { StimulusParams } from '../../../store/types';

export default function Task({ parameters }: StimulusParams<{ taskid: string, value: number, mapping: Mapping }>) {
    const mean = parameters.value
    const n = 25;
    const SD = 15;

    const { data } = useMemo(() => {
        // generate a random sequence drawn from a Beta distribution scaled to [0, 100]
        // with mean `mean` and standard deviation `SD`, shifted so its average is exactly `mean`
        const data = sampleBeta(n, mean, SD);

        return { data };
    }, []); // fixed per trial mount

    useEffect(() => {
        console.log(data);
    }, [data]);

    return (
        <Stack style={{ width: '100%', height: '100%' }}>
            <h3 className="trialHeader">Training</h3>
            <Text>
                In the following sonification of a dataset, you will be presented with five data points, with values ranging between zero and 100. You will be asked to compare the values of two of the data points. The values that you are supposed to compare will be marked by a distinct sound before they are played. When you are ready, please play the sonification.
            </Text>
            <Center>
                <BarPlot data={data} />
            </Center>
            <Center>
                <AudioPlot data={data} mapping={parameters.mapping} />
            </Center>
            <Text>
                <span className="questionPrompt">What percentage does the smaller value represent of the larger value. Please enter a number between 0 and 100.</span>
                <span className="requiredQuestion">*</span><br/>
                <span className="questionSecondaryText">The two values are marked by a distinct sound preceding the sound encoding.</span>
            </Text>
        </Stack>
    );
}