import { useMemo } from 'react';
import { Center, Stack, Text, Group } from '@mantine/core';
import BarPlot from './barplot';
import AudioPlot from './sonification';
import { sampleBeta } from './betaDist';
import { StimulusParams } from '../../../store/types';

export default function Task({parameters}: StimulusParams<{ taskid: string, mapping: string, prop: number }>) {
    const n = 25;
    const means = [50, 20, 35, 60, 70];
    const SD = 15

    const { data, dataA, dataB, dataC, dataD } = useMemo(() => {
        const data = sampleBeta(n, means[0], SD);

        // generate a random sequence of numbers
        const dataA = [0, 100];
        const dataB = sampleBeta(n, means[2], SD);
        const dataC = sampleBeta(n, means[3], SD);
        const dataD = sampleBeta(n, means[4], SD);


        return { data, dataA, dataB, dataC, dataD};
    }, []); // fixed per trial mount

    const exampleMapping = "pitch"

    return (
        <Group>
            <Stack style={{ width: '100%', height: '100%' }}>
                <h2 className="trialHeader">Tutorial</h2>
                <Text>
                    In the following section, you will be presented with a sonification of a dataset. The dataset comprises of twenty five data points, with values ranging between one and 100. You will be asked to estimate the mean of the dataset.
                </Text>
                <h3 className="trialHeader">Example stimuli</h3>
                <Text>
                    Below is an example of what a sonification that would be presented to you looks like. Your task is to estimate the mean of all of the values.
                </Text>
                <Center>
                    <BarPlot data={data} indicators={[]} />
                </Center>
                <Center>
                    <AudioPlot data={data} mapping={exampleMapping} indicators={[]}  label="Play example"/>
                </Center>
                <h3 className="trialHeader">Minimum and Maximum Stimuli</h3>
                <Text>
                    The data values in the sonification below are 1 and 100 respectively. These are the minimum and maximum values (and thus pitch) that you will be hear.
                </Text>
                <AudioPlot data={dataA} mapping={exampleMapping} indicators={[]}  label="Play lowest and highest tone"/>
                <h3 className="trialHeader">How to Estimate the Mean: example #1</h3>
                <Text>
                    In this study, you will be asked to estimate the mean of the values presented to you. For instance, take the following sonification
                </Text>
                <AudioPlot data={dataB} mapping={exampleMapping} indicators={[]}  label="Play example 1"/>
                <Text>
                    The mean of the values is 20. Thus, the answer we are looking for is 20.
                </Text>
                <h3 className="trialHeader">How to Estimate the Mean: example #2</h3>
                <AudioPlot data={dataC} mapping={exampleMapping} indicators={[]}  label="Play example 2"/>
                <Text>
                    The mean of the values is 35. Thus, the answer we are looking for is 35.
                </Text>
                <h3 className="trialHeader">How to Estimate the Mean: example #3</h3>
                <AudioPlot data={dataD} mapping={exampleMapping} indicators={[]}  label="Play example 3"/>
                <Text>
                    The mean of the values is 60. Thus, the answer we are looking for is 60.
                </Text>
                <h3 className="trialHeader">Next: Training</h3>
                <Text>
                    Over the next four pages, you will encounter training trials. For these trials, you will be given feedback on whether the answer is correct or not.
                </Text>
            </Stack>
        </Group>
    );
}